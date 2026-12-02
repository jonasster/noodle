import { describe, expect, it } from 'vitest';
import { strToU8 } from 'fflate';
import { parseImsccEntries, parseMbzEntries, prepareImportedProjects } from './course-import';

function makeEntries(entries: Record<string, string | Uint8Array>): Map<string, Uint8Array> {
  return new Map(
    Object.entries(entries).map(([path, value]) => [
      path,
      typeof value === 'string' ? strToU8(value) : value,
    ]),
  );
}

describe('course import helpers', () => {
  it('parses a lightweight IMSCC package and prepares per-section projects', async () => {
    const course = parseImsccEntries(makeEntries({
      'imsmanifest.xml': `<?xml version="1.0" encoding="UTF-8"?>
        <manifest identifier="course">
          <organizations>
            <organization identifier="org-1">
              <title>Sample Course</title>
              <item identifier="section-1">
                <title>Week 1</title>
                <item identifier="item-1" identifierref="res-html">
                  <title>Welcome Page</title>
                </item>
                <item identifier="item-2" identifierref="res-url">
                  <title>Resource Link</title>
                </item>
                <item identifier="item-3">
                  <title>Quiz Shell</title>
                </item>
              </item>
            </organization>
          </organizations>
          <resources>
            <resource identifier="res-html" type="webcontent" href="content/welcome.html" />
            <resource identifier="res-url" type="imswl_xmlv1p1" href="links/resource.xml" />
          </resources>
        </manifest>`,
      'content/welcome.html': `<!DOCTYPE html><html><body><h1>Welcome Page</h1><img src="../media/banner.png" alt="Banner" /></body></html>`,
      'links/resource.xml': `<resource><url>https://example.com/reading</url><description>Course reading</description></resource>`,
      'media/banner.png': new Uint8Array([137, 80, 78, 71]),
    }));

    expect(course.source).toBe('imscc');
    expect(course.title).toBe('Sample Course');
    expect(course.sections).toHaveLength(1);
    expect(course.sections[0].items).toHaveLength(2);
    expect(course.assets.map((asset) => asset.path)).toContain('media/banner.png');
    expect(course.unsupportedItems).toHaveLength(1);

    const { projects, report } = prepareImportedProjects(course, {
      projectMode: 'per-section',
      unsupportedMode: 'placeholder',
    }, new Map([
      ['media/banner.png', {
        assetId: 'asset-banner',
        dataUrl: 'data:image/png;base64,AAAA',
        mimeType: 'image/png',
      }],
    ]));

    expect(projects).toHaveLength(2);
    expect(report.createdProjects).toBe(2);
    expect(report.placeholderItems).toBe(1);
    expect(report.importedAssets).toBe(1);

    const sectionProject = projects[1];
    expect(sectionProject.blocks.some((block) => block.type === 'image' && block.assetId === 'asset-banner')).toBe(true);
    expect(sectionProject.blocks.some((block) => block.type === 'importPlaceholder')).toBe(true);
  });

  it('parses a Moodle backup package and reports skipped unsupported items', async () => {
    const course = parseMbzEntries(makeEntries({
      'course.xml': `<course><fullname>Backup Course</fullname></course>`,
      'sections/section_1/section.xml': `<section><id>42</id><name>Module 1</name></section>`,
      'activities/page_1/page.xml': `<page><name>Overview</name><content><![CDATA[<p>Hello from backup</p>]]></content><sectionid>42</sectionid></page>`,
      'activities/url_2/url.xml': `<url><name>Reading List</name><intro>Useful links</intro><externalurl>https://example.com/list</externalurl><sectionid>42</sectionid></url>`,
      'activities/forum_3/forum.xml': `<forum><name>Discuss</name><intro>Forum prompt</intro><sectionid>42</sectionid></forum>`,
    }));

    expect(course.source).toBe('mbz');
    expect(course.title).toBe('Backup Course');
    expect(course.sections).toHaveLength(1);
    expect(course.sections[0].items).toHaveLength(2);
    expect(course.unsupportedItems).toHaveLength(1);
    expect(course.unsupportedItems[0].moodleType).toBe('forum');

    const { projects, report } = prepareImportedProjects(course, {
      projectMode: 'combined',
      unsupportedMode: 'skip',
    }, new Map());

    expect(projects).toHaveLength(1);
    expect(report.createdProjects).toBe(1);
    expect(report.editableItems).toBe(2);
    expect(report.placeholderItems).toBe(0);
    expect(report.skippedItems).toBe(1);
  });
});
