# Contract Changes and Notes

Endpoints, response shapes, error codes and enums follow Shared API Contract v1, with these
stricter request checks:

- `PUT /v1/me/consent`: `version` must equal the current `consentVersion` from `GET /v1/meta`;
  otherwise `422 VALIDATION_ERROR` with `details.currentVersion`.
- Query parameters are validated: `limit` must be a positive integer; `status`, `kind`, `type`
  filters and boolean flags (`saved`, `keepMaterials`, `active`) must be known values. Invalid
  values return `422 VALIDATION_ERROR` instead of being ignored.
- Malformed JSON bodies return `400 VALIDATION_ERROR`.
- Validation `details.fields` lists `{ path, message }` entries only.
- Blank titles and blank chat messages (whitespace only) are rejected with `422`.
- `GET /v1/jobs` returns at most the 100 newest jobs.
- Custom error messages are shown to English clients; Thai clients receive the localized message
  for the error code.
