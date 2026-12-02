# Security

## Reporting a problem

Please **do not open a public issue** for a security problem. Report it privately through GitHub instead: on this repository, open the **Security** tab and choose **Report a vulnerability** (or go straight to [the form](https://github.com/jonasster/noodle/security/advisories/new)).

Please include what you found, how to reproduce it, and which version or commit you tested. You can expect a first answer within a week. Once a fix is released, the advisory is published with credit to you, unless you would rather not be named.

## Supported versions

Noodle is young, and only the latest release gets security fixes.

| Version | Security fixes |
| --- | --- |
| Latest 0.x release | Yes |
| Older releases | No |

## What is in scope

- The builder: for example script injection through imported HTML, course packages or `.noodle` project files.
- The exported HTML: content that runs scripts when it is pasted into Moodle or opened as a document.
- The Docker image and its Nginx configuration, and the documented ways of running it.

Out of scope: problems in Moodle itself, in your reverse proxy or in other software around Noodle, and anything that needs someone to paste malicious HTML into their own page on purpose.

## How Noodle is built

For people running it, so you know what to rely on:

- There is no backend and no accounts. The server hands out static files; pages, templates and images stay in each author's browser (`localStorage` and IndexedDB).
- The container's start script only writes plain `http(s)` URLs into `config.js` and ignores anything else.
- HTTPS and keeping the host up to date are up to you: see [docs/SELF-HOSTING.md](docs/SELF-HOSTING.md).
