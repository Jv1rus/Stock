Place the application logo file(s) in this folder.

- Expected logo filename used by the app: `oga-DYXtje37.png`
- The app and PDF exporter reference `/assets/oga-DYXtje37.png` by default.

To add the logo, copy the provided PNG into this folder (so it lives at `public/assets/oga-DYXtje37.png`).

Example (PowerShell):

# from the folder containing the PNG attachment
Copy-Item .\oga-DYXtje37.png .\public\assets\oga-DYXtje37.png

Notes:
- Vite serves files in `public/` at the site root, so `/assets/oga-DYXtje37.png` will be available at runtime.
- After placing the file, reload the app and try an export; the logo should appear in PDF headers and the app header.
