<div align="center">
  <a href="https://github.com/mkgp-dev/resume-makinator">
    <img src="public/logo.png" alt="Resume Makinator logo" width="150" height="90">
  </a>

<h3 align="center">resume-makinator</h3>

  <p align="center">
    A free resume builder that runs in your browser and exports a PDF.
    <br />
    <a href="https://rm.mkgpdev.xyz">Visit the site</a>
    &middot;
    <a href="https://github.com/mkgp-dev/resume-makinator/issues/new?template=bug_report.md">Report a bug</a>
    &middot;
    <a href="https://github.com/mkgp-dev/resume-makinator/issues/new?template=template_request.md">Request a template</a>
  </p>
</div>

![The editor at 1440 pixels wide: a Work Experience entry with its bullet points on the left, the finished resume page on the right](docs/screenshots/editor.png)

## About the project

A friend needed a resume but didn't want to fight Word over formatting, spacing and layout. I built Resume Makinator so they could fill in fields, change a few options and download the result.

You type on the left and the resume page updates on the right. There is no account to create, and your resume data stays in your browser.

## How it works

1. Open [the site](https://rm.mkgpdev.xyz) and select **Get started**.
2. Fill in the sections you need. There are nine: About You, Contact Info, Education, Skills, Work Experience, Personal Projects, Certificates, Achievements and References.
3. Open **Template Settings** to pick a template and switch on the sections you want in the PDF. Until you do, a new resume shows only your name, position, contact details and summary.
4. Download the PDF from the preview.

## Features

### Editor

- Add, collapse, delete and reorder the entries in a section. Reordering works by dragging or from the keyboard.
- Describe a job or a project with a short summary or with bullet points.
- Open any section by its own address. The browser's back and forward buttons move between sections.

### Templates and layout

- Choose from four templates: Simple Whitepaper, Classic, Modern and Modern Alt.
- Set the paper size (A4 or Letter), the font, the font size and the spacing.
- Change the accent color in Modern or the banner color in Modern Alt.
- Show, hide and reorder the sections. In Modern you can also move a section between the sidebar and the main content.

![Template Settings with the Modern template selected, next to the resume it produces](docs/screenshots/template-settings.png)

### Preview

- The preview shows the same PDF that you download.
- Page through it, zoom, download it or open it in a new tab.
- If the preview can't load in your browser, a **Generate PDF** button makes the file instead.

### Phones and tablets

On smaller screens the preview opens over the editor from the **Preview** button. On a phone, the menu button in the top bar lists the sections, and the preview fits the page to the screen without the zoom and page buttons.

<p align="center">
  <img src="docs/screenshots/phone-editor.png" alt="The Work Experience form on a phone" width="300">
  &nbsp;
  <img src="docs/screenshots/phone-preview.png" alt="The resume preview on a phone" width="300">
</p>

### Your data

- Your resume is saved in your browser's storage. The site has no server that stores it.
- **Transfer Data** downloads your resume as a JSON file. Import that file to restore a backup or to move to another device.
- Files downloaded from version 3.2.0 can be imported into 4.0.0.

The **Chat assistant** tab is disabled for now.

## Built with

- **React** and **Vite** for the app and its build.
- **Mantine** for the UI components, with CSS modules for layout and styles.
- **Zustand** for the resume data and settings while you edit.
- **localForage** for saving them in the browser with IndexedDB.
- **react-pdf** for generating the PDF.
- **PDF.js** (`pdfjs-dist`) for drawing the preview.
- **dnd kit** for reordering entries and sections.

## Contributing

Contributions are welcome as long as they respect the license.

- **Report a bug**: open an issue with a clear description and the steps to reproduce it.
- **Request a template**: open an issue with examples of the style you have in mind, or links to them.
- **Suggest an improvement**: open an issue that explains what you'd like to see.
- **Submit a fix or a feature**: fork the repository, create a branch and open a pull request.

## Special credits

Thanks to [Pollinations AI](https://pollinations.ai), which powered the chat assistant in earlier versions.

## License

This is a source-available project. You can use it and modify it for personal, non-commercial purposes, but you may not redistribute it or claim it as your own. See the [LICENSE](./LICENSE) file for full details.
