const site = 'https://sites.google.com/view/zhenyangsun';
const email = 'zhenyang.sun@mail.utoronto.ca';
const paper = 'https://doi.org/10.3389/fncir.2023.1076761';

function link(url, label) {
  return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
}

export function profile(id) {
  switch (id) {
    case 'about':
      return `
        <h2>Hi, I’m Zhenyang Sun.</h2>
        <p>I study how neurons and glial cells interact. I use computer models and applied mathematics to explore those interactions, from the inner workings of a cell to entire neural circuits.</p>
        <p>I’m pursuing a PhD in neuroscience at the University of Toronto. I work with Maurizio De Pitta and Frances K. Skinner at the Krembil Research Institute.</p>`;

    case 'research':
      return `
        <h2>Neural modelling</h2>
        <p>${link(paper, 'How currents balance to produce theta resonance in a simplified OLM cell model')}</p>
        <p><small>Zhenyang Sun, David Crompton, Milad Lankarany, and Frances K. Skinner<br>
          <em>Frontiers in Neural Circuits</em> · 2023</small></p>
        <h3>Conference posters</h3>
        <ul>
          <li><strong>2023</strong> · Generating branching models of astrocytes. International Astrocyte School, Bertinoro, Italy.</li>
          <li><strong>2022</strong> · Modelling theta resonance in OLM cells with a single compartment. Canadian Neuroscience Meeting, Toronto.</li>
        </ul>
        <p>${link(`${site}/publications-and-presentations`, 'Publications and presentations')}</p>`;

    case 'education':
      return `
        <h2>University of Toronto</h2>
        <p><strong>2022–present</strong> · PhD in Neuroscience, Department of Physiology</p>
        <p><strong>2018–2022</strong> · BSc, double major in Computer Science and Neuroscience</p>
        <h3>Selected awards</h3>
        <ul>
          <li>2024–2027 · NSERC doctoral scholarship</li>
          <li>2024 · BrightFocus Travel Award</li>
          <li>2023–2024 · NSERC master’s scholarship</li>
        </ul>
        <p>${link(`${site}/education-and-qualifications`, 'Full list of awards')}</p>`;

    case 'contact':
      return `
        <h2>Get in touch</h2>
        <p>Have a question about my research? Send me an email.</p>
        <p><a href="mailto:${email}">${email}</a>
          <button type="button" data-copy="${email}">Copy</button>
        </p>
        <p>${link('https://www.linkedin.com/in/zhenyangsun2000', 'LinkedIn')} · ${link('https://x.com/Zhenyangsun2000', 'X @Zhenyangsun2000')}</p>
        <p>${link(`${site}/home`, 'Academic homepage')}</p>`;

    default:
      return '';
  }
}
