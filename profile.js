const site = 'https://sites.google.com/view/zhenyangsun';
const email = 'zhenyang.sun@mail.utoronto.ca';
const paper = 'https://doi.org/10.3389/fncir.2023.1076761';
const poster = './assets/poster-cns2026.pdf';

function link(url, label) {
  return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
}

export function profile(id) {
  switch (id) {
    case 'about':
      return `
        <h2>Hi, I’m Zhenyang Sun.</h2>
        <p>I study how neurons and glial cells interact. I use computer models and applied mathematics to explore those interactions, from the inner workings of a cell to entire neural circuits.</p>
        <p>I’m a PhD candidate in the Department of Physiology at the University of Toronto, supervised by Maurizio De Pittà in the NGI Lab. My project asks what gives astrocytes their shape, and how to grow realistic ones on a computer.</p>
        <p>My latest poster is on the wall to the right of the window. You can also ${link(poster, 'open it as a PDF')}.</p>`;

    case 'research':
      return `
        <h2>Research experience</h2>
        <h3>PhD project</h3>
        <p><small>NGI Lab, University of Toronto · Sept 2022–present<br>Supervisor: Maurizio De Pittà</small></p>
        <ul>
          <li>Developed unsupervised methods for classifying astrocyte morphologies.</li>
          <li>Fitted curves and statistical models to astrocyte topological features.</li>
          <li>Developed an algorithm that generates astrocyte morphologies.</li>
        </ul>
        <h3>Visiting scholar</h3>
        <p><small>Cuntz Lab, Ernst Strüngmann Institute for Neuroscience, Frankfurt · Feb–Apr 2024<br>Supervisors: Hermann Cuntz and Peter Jedlicka</small></p>
        <ul>
          <li>Developed tools for analysing 3D reconstructions of astrocytes.</li>
          <li>Built a prototype of the astrocyte generative algorithm.</li>
        </ul>
        <h3>Skinner Lab</h3>
        <p><small>Krembil Research Institute, Toronto · Summers 2020–2022<br>Supervisors: Frances Skinner, and Milad Lankarany in 2022</small></p>
        <ul>
          <li><strong>2022</strong> · Helped develop a Kalman filter-based tool that fits conductance-based neuron models to recordings in real time. Wrote and revised the paper below.</li>
          <li><strong>2021</strong> · Used genetic algorithms to fit neuron models to electrophysiology data, and approximated in vivo-like membrane voltage with Ornstein–Uhlenbeck processes.</li>
          <li><strong>2020</strong> · Simulated multicompartment neuron models in NEURON and NMODL, and reduced complex models to simpler ones.</li>
        </ul>
        <h2>Publication</h2>
        <p>${link(paper, 'Reduced oriens-lacunosum/moleculare cell model identifies biophysical current balances for in vivo theta frequency spiking resonance')}</p>
        <p><small>Zhenyang Sun, David Crompton, Milad Lankarany, and Frances K. Skinner<br>
          <em>Frontiers in Neural Circuits</em> 17, 1076761 · 2023</small></p>
        <h2>Posters</h2>
        <ul>
          <li><strong>2026</strong> · ${link(poster, 'Universal rules for growing artificial astrocytes at electron microscopy resolution')}<br>
            <small>CNS*2026, Halifax · Neuronto, Toronto</small></li>
          <li><strong>2025</strong> · Distinct morphological features differentiate astrocyte and neuron morphology<br>
            <small>Brainmodes, Toronto · Neuronto, Toronto</small></li>
          <li><strong>2024–2025</strong> · Biophysically constrained generative algorithm synthesizing realistic astrocytes in silico<br>
            <small>2025: EMBO Astrocyte, Venice<br>2024: Canadian Neuroscience Meeting, Vancouver · Neuronto, Krembil Research Day, and Frontiers in Physiology, Toronto</small></li>
          <li><strong>2023</strong> · Automatic synthesis of astrocytic trees in silico through generative modeling<br>
            <small>International Astrocyte School, Bertinoro · Canadian Neuroscience Meeting, Montreal · Frontiers in Physiology, Toronto</small></li>
          <li><strong>2022</strong> · Reduced but not diminished: The single-compartment oriens lacunosum-moleculare (OLM) cell model captures detailed behavior and explains theta resonance in OLM cells<br>
            <small>Canadian Neuroscience Meeting, Toronto · CPIN Research Day, Toronto · Canadian Computational Neuroscience Spotlight, virtual</small></li>
        </ul>`;

    case 'education':
      return `
        <h2>University of Toronto</h2>
        <p><strong>2022–present</strong> · PhD candidate, Department of Physiology<br><small>Computational neuroscience</small></p>
        <p><strong>2018–2022</strong> · Bachelor’s degree, Neuroscience Specialist and Computer Science Major<br><small>cGPA 3.84</small></p>
        <h2>Awards</h2>
        <ul>
          <li>2026–2027 · DAAD Research Grant in Germany</li>
          <li>2024–2027 · NSERC Canada Graduate Scholarship, Doctoral</li>
          <li>2024 · BrightFocus Travel Award</li>
          <li>2024 · Michael Smith Foreign Study Supplement</li>
          <li>2023–2024 · NSERC Canada Graduate Scholarship, Master’s</li>
          <li>2023–2024 · Ontario Graduate Scholarship (declined)</li>
          <li>2023 · University of Toronto SGS Conference Grant</li>
          <li>2023 · IBRO Travel Grant</li>
          <li>2022–2023 · University of Toronto Fellowship, Physiology</li>
          <li>2019–2022 · University of Toronto Dean’s Scholar</li>
          <li>2019, 2022 · New College Council In-Course Scholarship</li>
          <li>2020 · NSERC Undergraduate Student Research Award</li>
          <li>2018 · University of Toronto Scholar</li>
        </ul>`;

    case 'teaching':
      return `
        <h2>Teaching</h2>
        <ul>
          <li><strong>2025</strong> · Teaching assistant, CSC420 Image Understanding, University of Toronto. Short lectures on applying theory to real image analysis problems, and office hours.</li>
          <li><strong>2023</strong> · Teaching assistant, CSC258 Computer Organization, University of Toronto. Supervised labs in assembly language.</li>
          <li><strong>2023</strong> · Physiology Day mentor, University of Toronto. Designed and led a computational neuroscience workshop for high school students.</li>
          <li><strong>2022–present</strong> · Private science tutor in image understanding, human physiology, and computer models and limitations.</li>
          <li><strong>2021–2022</strong> · Teaching assistant in abstract linear algebra, Easy4Edu Inc.</li>
        </ul>
        <h2>Leadership and service</h2>
        <ul>
          <li><strong>2024–present</strong> · Research assistant supervision, NGI Lab. Interview, teach, and supervise students working on electron microscopy data, 3D rendering in Blender, and morphological analysis.</li>
          <li><strong>2023</strong> · Volunteer, KCN Symposium, Krembil Research Institute. Speaker support, promotional graphics, and IT.</li>
          <li><strong>2019–2020</strong> · Recognized Study Group leader in genetics and human physiology, University of Toronto.</li>
        </ul>`;

    case 'contact':
      return `
        <h2>Get in touch</h2>
        <p>Have a question about my research? Send me an email.</p>
        <p><a href="mailto:${email}">${email}</a>
          <button type="button" data-copy="${email}">Copy</button>
        </p>
        <p>${link('https://www.linkedin.com/in/zhenyangsun2000', 'LinkedIn')} · ${link('https://x.com/Zhenyangsun2000', 'X @Zhenyangsun2000')} · ${link('https://github.com/sunzhenyang2018', 'GitHub')}</p>
        <p>${link(`${site}/home`, 'Academic homepage')}</p>`;

    default:
      return '';
  }
}
