const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');

const outputDir = path.resolve(__dirname);

// Create sample resumes directories if they don't exist
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// 1. Write Resume 1 (TXT) - High Fit
const resume1Text = `
Alex Coder
Email: alex.coder@gmail.com
Phone: +1 555-019-2834
Address: Seattle, WA

Professional Summary:
Passionate Software Engineer with 6 years of experience in backend development. Expert in building highly optimized microservices, REST APIs, and database schemas.

Skills:
JavaScript, TypeScript, Node.js, Express, SQL, PostgreSQL, Docker, AWS, Git, Unit Testing, CI/CD.

Work Experience:
Lead Backend Engineer | TechCorp (2022 - Present)
- Designed and built Node.js microservices serving 10M+ daily active users.
- Optimized database SQL queries and indexing, reducing latency by 35%.
- Maintained CI/CD pipelines and deployed Dockerized services to AWS ECS.

Software Developer | DevFlow Studio (2020 - 2022)
- Built RESTful APIs using Express and Node.js.
- Designed schema migrations and managed PostgreSQL instances.
- Collaborated with frontend engineers using React to implement core dashboard features.

Education:
Bachelor of Science in Computer Science | University of Washington (2016 - 2020)
`;

fs.writeFileSync(path.join(outputDir, 'resume_1.txt'), resume1Text.trim(), 'utf8');
console.log('Generated resume_1.txt');

// 2. Write Resume 2 (TXT) - Low Fit
const resume2Text = `
Sophia UI
Email: sophia.ui@example.com
Phone: 202-555-0143
Address: Boston, MA

Professional Summary:
Creative Frontend Developer with 2 years of experience specializing in UI/UX design, React, and interactive web elements.

Skills:
HTML5, CSS3, TailwindCSS, JavaScript, React, Redux, Figma, UI/UX Design, REST APIs, Jest.

Work Experience:
Junior UI Developer | Pixel Perfect Agency (2024 - Present)
- Crafted responsive web pages using React and TailwindCSS.
- Translated high-fidelity Figma designs into pixel-perfect modular components.
- Integrated REST APIs with React application state.

Frontend Intern | WebStart Co. (2023 - 2024)
- Developed responsive HTML landing pages and worked with CSS animations.
- Tested UI components using Jest.

Education:
Associate Degree in Web Design | Boston Community College (2021 - 2023)
`;

fs.writeFileSync(path.join(outputDir, 'resume_2.txt'), resume2Text.trim(), 'utf8');
console.log('Generated resume_2.txt');

// 3. Write Resume 3 (PDF) - High/Medium Fit using pdfkit
const doc = new PDFDocument({ margin: 50 });
const pdfPath = path.join(outputDir, 'resume_3.pdf');
const stream = fs.createWriteStream(pdfPath);

doc.pipe(stream);

// Add styling
doc.fillColor('#0f172a').fontSize(22).font('Helvetica-Bold').text('Asha Rao', { align: 'left' });
doc.fontSize(10).font('Helvetica').fillColor('#4b5563').text('Email: asha.rao@workmail.com  |  Phone: 415-555-0199  |  San Francisco, CA', { lineGap: 15 });

doc.strokeColor('#e5e7eb').lineWidth(1).moveTo(50, 95).lineTo(550, 95).stroke();
doc.moveDown(1.5);

doc.fillColor('#4338ca').fontSize(14).font('Helvetica-Bold').text('Summary', { lineGap: 6 });
doc.fillColor('#1f2937').fontSize(10).font('Helvetica').text(
  'Detail-oriented Software Engineer with 4.5 years of experience in full-stack and backend systems. Specialized in developing REST APIs, configuring Docker containers, and managing database schema migrations.',
  { width: 500, align: 'justify', lineGap: 12 }
);

doc.fillColor('#4338ca').fontSize(14).font('Helvetica-Bold').text('Skills', { lineGap: 6 });
doc.fillColor('#1f2937').fontSize(10).font('Helvetica').text(
  'Programming: Node.js, JavaScript, TypeScript, SQL, HTML, CSS\nLibraries/Frameworks: Express, React, SQLite\nTools/Cloud: Docker, Git, AWS (S3, EC2), CI/CD pipelines',
  { width: 500, lineGap: 12 }
);

doc.fillColor('#4338ca').fontSize(14).font('Helvetica-Bold').text('Experience', { lineGap: 6 });
doc.fillColor('#111827').fontSize(11).font('Helvetica-Bold').text('Software Engineer  |  CloudScale Inc. (2022 - Present)');
doc.fillColor('#1f2937').fontSize(10).font('Helvetica').text(
  '- Engineered secure REST APIs using Node.js, TypeScript, and Express.\n- Handled database schema designs and queries using SQLite for file caching and SQLite storage.\n- Packaged microservices into Docker containers for local and cloud staging environments.',
  { width: 500, lineGap: 6 }
);

doc.moveDown(0.5);
doc.fillColor('#111827').fontSize(11).font('Helvetica-Bold').text('Junior Developer  |  BetaSoft Labs (2020 - 2022)');
doc.fillColor('#1f2937').fontSize(10).font('Helvetica').text(
  '- Assisted in building full-stack applications using Node.js and React.\n- Authored SQL migration scripts and performed unit testing.',
  { width: 500, lineGap: 12 }
);

doc.fillColor('#4338ca').fontSize(14).font('Helvetica-Bold').text('Education', { lineGap: 6 });
doc.fillColor('#1f2937').fontSize(10).font('Helvetica').text(
  'Master of Science in Computer Science | Stanford University (2018 - 2020)\nBachelor of Science in Information Technology | University of San Francisco (2014 - 2018)',
  { width: 500 }
);

doc.end();

stream.on('finish', () => {
  console.log('Generated resume_3.pdf successfully via pdfkit.');
});
