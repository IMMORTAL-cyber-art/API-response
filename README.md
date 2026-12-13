# API Evolution Lab

An interactive learning dashboard for API versioning, schema evolution, and backward compatibility. The API is simulated entirely in the browser with HTML, CSS, and vanilla JavaScript; it does not contact a server or external service.

## Run locally

Open `index.html` in a modern browser. No build step, package installation, or local server is required.

## Features

- **Dashboard:** Overview of the three mock API versions and fifteen supported method/route combinations.
- **API Simulator:** Send simulated `GET` and `POST` requests to user collections, and `GET`, `PUT`, or `DELETE` requests to individual users at `/api/vN/users/{id}`. Responses include JSON, status codes, and simulated response times. POST and PUT bodies are validated against each version's request shape.
- **Version Comparison:** Inspect field-by-field differences and sample user responses.
- **Compatibility Lab:** Check whether an old or updated client can consume a selected API version, review the three common compatibility scenarios, and simulate four kinds of breaking changes.
- **Documentation:** Short explanations and practical examples of versioning concepts.
- **Utilities:** Copy response JSON, reset the request, use example POST bodies, and navigate between sections.

## Mock endpoint contracts

| Method | Route | POST request body |
| --- | --- | --- |
| GET / POST | `/api/v1/users` | `{"name":"Karthik","email":"user@example.com"}` |
| GET | `/api/v1/users/{id}` | Not required |
| PUT | `/api/v1/users/{id}` | `{"name":"Karthik","email":"user@example.com"}` |
| DELETE | `/api/v1/users/{id}` | Not required |
| GET / POST | `/api/v2/users` | `{"fullName":"Karthik","email":"user@example.com","phone":"9876543210"}` |
| GET | `/api/v2/users/{id}` | Not required |
| PUT | `/api/v2/users/{id}` | `{"fullName":"Karthik","email":"user@example.com","phone":"9876543210"}` |
| DELETE | `/api/v2/users/{id}` | Not required |
| GET / POST | `/api/v3/users` | `{"profile":{"fullName":"Karthik","emailAddress":"user@example.com"}}` |
| GET | `/api/v3/users/{id}` | Not required |
| PUT | `/api/v3/users/{id}` | `{"profile":{"fullName":"Karthik","emailAddress":"user@example.com"}}` |
| DELETE | `/api/v3/users/{id}` | Not required |

Collection `GET` returns a `data` array and version metadata; item `GET` returns one user. A valid `POST` adds a mock user in memory and returns `201`. A valid `PUT` replaces an existing user's version-specific fields and returns `200`. `DELETE` removes an existing user and returns `204 No Content` (shown as JSON `null` in the response viewer). Missing users and unknown routes return `404`; unsupported method/route combinations return `405`; invalid JSON returns `400`; invalid or missing version-specific fields return `422`.

## GitHub Pages

The project files are in the repository root. In GitHub, open **Settings → Pages**, select **Deploy from a branch**, choose `main` and `/(root)`, then save. GitHub Pages will use the root `index.html`; its stylesheet and script references are relative sibling paths. No external fonts or runtime dependencies are required; the CSS uses local system-font fallbacks.
