import * as satellite from 'https://esm.sh/satellite.js@7.2.0';

(() => {
  const selector = document.getElementById('track-object');
  const button = document.getElementById('track-fetch');
  const status = document.getElementById('track-status');
  const result = document.getElementById('track-result');
  if (!selector || !button || !status || !result) return;

  const fmt = (value, digits = 3) => Number(value).toLocaleString('fr-FR', { maximumFractionDigits: digits });
  const safe = value => String(value ?? '—');
  const setStatus = message => { status.textContent = message; };
  const showData = (title, rows, meta) => {
    result.replaceChildren();
    const heading = document.createElement('h3'); heading.textContent = title; result.append(heading);
    const grid = document.createElement('div'); grid.className = 'track-data-grid';
    for (const [label, value] of rows) {
      const cell = document.createElement('div');
      const small = document.createElement('small'); small.textContent = label;
      const strong = document.createElement('strong'); strong.textContent = safe(value);
      cell.append(small, strong); grid.append(cell);
    }
    result.append(grid);
    const foot = document.createElement('p'); foot.className = 'tiny-note'; foot.textContent = meta; result.append(foot);
    result.hidden = false;
  };

  async function trackEarthSatellite() {
    const url = 'https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=JSON';
    const response = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error('CelesTrak indisponible (HTTP ' + response.status + ')');
    const payload = await response.json();
    const omm = Array.isArray(payload) ? payload[0] : payload;
    if (!omm || !omm.OBJECT_NAME) throw new Error('Éléments orbitaux ISS introuvables.');
    const satrec = satellite.json2satrec(omm);
    const now = new Date();
    const state = satellite.propagate(satrec, now);
    if (!state || !state.position || !state.velocity) throw new Error('La propagation SGP4 de l’ISS a échoué (code ' + satrec.error + ').');
    const gmst = satellite.gstime(now);
    const geo = satellite.eciToGeodetic(state.position, gmst);
    const lat = satellite.degreesLat(geo.latitude);
    const lon = satellite.degreesLong(geo.longitude);
    const alt = geo.height;
    const speed = Math.hypot(state.velocity.x, state.velocity.y, state.velocity.z);
    const ageMinutes = (now - new Date(omm.EPOCH)) / 60000;
    showData('ISS — Station spatiale internationale', [
      ['Latitude', fmt(lat, 4) + '°'],
      ['Longitude', fmt(lon, 4) + '°'],
      ['Altitude', fmt(alt, 1) + ' km'],
      ['Vitesse', fmt(speed, 4) + ' km/s'],
      ['NORAD ID', omm.NORAD_CAT_ID],
      ['Époque des éléments', new Date(omm.EPOCH).toLocaleString('fr-FR', { timeZone: 'UTC', timeZoneName: 'short' })]
    ], 'Calcul à ' + now.toLocaleString('fr-FR', { timeZone: 'UTC', timeZoneName: 'short' }) + ' à partir des éléments OMM CelesTrak et du propagateur SGP4. Âge des éléments : ' + fmt(ageMinutes, 1) + ' min. Position ECI convertie en coordonnées géodétiques WGS-84. Précision dépendante de la fraîcheur des éléments et du modèle SGP4.');
  }

  async function trackJpl(target) {
    const now = new Date();
    const epoch = now.toISOString().replace('T', ' ').replace('Z', '').slice(0, 19);
    const params = new URLSearchParams({
      format: 'json',
      COMMAND: "'" + target + "'",
      OBJ_DATA: 'YES',
      MAKE_EPHEM: 'YES',
      EPHEM_TYPE: 'VECTORS',
      CENTER: '500@0',
      TLIST: "'" + epoch + "'",
      VEC_TABLE: '2',
      OUT_UNITS: 'KM-S',
      REF_PLANE: 'FRAME',
      REF_SYSTEM: 'ICRF'
    });
    const response = await fetch('https://ssd.jpl.nasa.gov/api/horizons.api?' + params.toString(), { signal: AbortSignal.timeout(25000) });
    if (!response.ok) throw new Error('NASA/JPL Horizons indisponible (HTTP ' + response.status + ')');
    const payload = await response.json();
    if (payload.error) throw new Error(payload.error);
    const text = payload.result || '';
    const data = text.split('$$SOE')[1]?.split('$$EOE')[0] || '';
    if (!data) throw new Error('Horizons n’a pas retourné de vecteur pour cet objet à cette date.');
    const read = key => {
      const match = data.match(new RegExp('(?:^|\\n)\\s*' + key + '\\s*=\\s*([+-]?[0-9.]+(?:E[+-]?[0-9]+)?)', 'i'));
      return match ? Number(match[1]) : null;
    };
    const x = read('X'), y = read('Y'), z = read('Z');
    const vx = read('VX'), vy = read('VY'), vz = read('VZ');
    if ([x,y,z,vx,vy,vz].some(v => !Number.isFinite(v))) throw new Error('Format du vecteur JPL inattendu ; résultat non interprété.');
    const name = selector.options[selector.selectedIndex].text;
    showData(name, [
      ['X barycentrique', fmt(x, 1) + ' km'],
      ['Y barycentrique', fmt(y, 1) + ' km'],
      ['Z barycentrique', fmt(z, 1) + ' km'],
      ['Vitesse X', fmt(vx, 6) + ' km/s'],
      ['Vitesse Y', fmt(vy, 6) + ' km/s'],
      ['Vitesse Z', fmt(vz, 6) + ' km/s']
    ], 'Éphéméride NASA/JPL Horizons calculée pour ' + epoch + ' UTC. Référentiel ICRF, origine barycentre du Système solaire. Les valeurs sont une solution calculée, pas une télémétrie en direct. Source : ssd-api.jpl.nasa.gov.');
  }

  async function run() {
    button.disabled = true; button.textContent = 'Calcul en cours…'; result.hidden = true;
    setStatus('Récupération des données orbitales et calcul de la position…');
    try {
      const target = selector.value;
      if (target === 'ISS') await trackEarthSatellite();
      else await trackJpl(target);
      setStatus('Calcul terminé · vérifie l’époque et la source indiquées sous les données.');
    } catch (error) {
      setStatus('Suivi indisponible : ' + error.message + ' Réessaie plus tard ou consulte directement la source officielle.');
      result.hidden = true;
    } finally { button.disabled = false; button.textContent = 'Actualiser la position ↗'; }
  }
  button.addEventListener('click', run);
})();
