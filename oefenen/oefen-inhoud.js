// Inhoud van de oefenwebsite H4 klas 1: werelden per niveau, uitleg en minigames.
// Elke minigame maakt zelf nieuwe sommen en herkent de bekende denkfouten.
(function () {
  // ---------- rekenhulpjes (met tekst, zodat er geen afrondfouten van de computer ontstaan) ----------
  const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const shuffle = list => { const copy = [...list]; for (let i = copy.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; } return copy; };

  // Een getal als { digits (BigInt), scale } : waarde = digits / 10^scale
  function dec(text) {
    let t = String(text).trim().replace(/[\s  ]/g, '').replace(',', '.');
    if (!/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return null;
    if (t.endsWith('.')) t = t.slice(0, -1);
    const negative = t.startsWith('-'); if (negative) t = t.slice(1);
    const [whole, frac = ''] = t.split('.');
    let digits = BigInt((whole || '0') + frac);
    if (negative) digits = -digits;
    return { digits, scale: frac.length };
  }
  // Invoer van een leerling: punt als duizendtal-scheiding herkennen (3.580) en als komma (3.58)
  function parseInput(text) {
    let t = String(text || '').trim().replace(/[\s  ]/g, '').replace(/[−–]/g, '-').replace(/^€/, '');
    if (!t) return null;
    if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '');
    t = t.replace(',', '.');
    if (!/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return null;
    return { value: dec(t), decimals: t.includes('.') ? t.split('.')[1].length : 0 };
  }
  const same = (a, b) => {
    if (!a || !b) return false;
    const s = Math.max(a.scale, b.scale);
    return a.digits * 10n ** BigInt(s - a.scale) === b.digits * 10n ** BigInt(s - b.scale);
  };
  function fmt(d, minDecimals = 0) {
    let s = (d.digits < 0n ? -d.digits : d.digits).toString().padStart(d.scale + 1, '0');
    let whole = d.scale ? s.slice(0, -d.scale) : s;
    let frac = d.scale ? s.slice(-d.scale) : '';
    frac = frac.replace(/0+$/, '');
    while (frac.length < minDecimals) frac += '0';
    whole = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return (d.digits < 0n ? '−' : '') + whole + (frac ? ',' + frac : '');
  }
  const num = (n, decimals) => dec(Number(n).toFixed(decimals));
  // komma verschuiven: × 10^k (k mag negatief zijn)
  const shift = (d, k) => (k >= 0 ? { digits: d.digits * 10n ** BigInt(k), scale: d.scale } : { digits: d.digits, scale: d.scale - k });
  // afronden op 'places' decimalen (negatief = op tientallen, honderdtallen …), 5 of hoger naar boven
  function round(d, places, mode = 'half') {
    const drop = d.scale - places;
    if (drop <= 0) return { digits: d.digits * 10n ** BigInt(-drop), scale: places < 0 ? 0 : places, places };
    const unit = 10n ** BigInt(drop);
    let q = d.digits / unit; const r = d.digits % unit;
    if (mode === 'half' && r * 2n >= unit) q += 1n;
    if (places >= 0) return { digits: q, scale: places };
    return { digits: q * 10n ** BigInt(-places), scale: 0 };
  }

  // ---------- minigames ----------
  const GAMES = {
    volgorde: {
      titel: 'Getallenlijn-sprint', icoon: '📏', leerdoel: 'Ordenen',
      uitleg: {
        titel: 'Decimale getallen op volgorde',
        stappen: [
          'Vergelijk eerst de gehelen (het deel vóór de komma).',
          'Zijn die gelijk? Vergelijk dan de tienden, daarna de honderdsten, daarna de duizendsten.',
          'Handig: zet nullen erachter zodat alle getallen evenveel decimalen hebben. 6,4 = 6,400 en dat is groter dan 6,309.'
        ],
        valkuil: 'Meer cijfers achter de komma betekent níet dat een getal groter is.'
      },
      vraag() {
        const base = randInt(0, 12);
        const values = new Map();
        // Altijd een paar valkuilen: een kort getal dat groter is dan een lang getal
        const tenth = randInt(2, 8);
        const make = (frac, scale) => { const d = { digits: BigInt(base) * 10n ** BigInt(scale) + BigInt(frac), scale }; values.set(fmt(d), d); };
        make(tenth, 1);
        make(tenth * 100 - randInt(1, 95), 3);
        make((tenth - 1) * 10 + randInt(1, 9), 2);
        make(randInt(1, 9) * 10 + randInt(1, 9), 3); // 0,0xx: begint met een nul
        while (values.size < 5) { const s = pick([1, 2, 3]); make(randInt(1, 10 ** s - 1), s); }
        const list = [...values.values()].slice(0, 5);
        const sorted = [...list].sort((a, b) => (a.digits * 10n ** BigInt(3 - a.scale) < b.digits * 10n ** BigInt(3 - b.scale) ? -1 : 1));
        return { soort: 'volgorde', tekst: 'Tik de getallen aan van klein naar groot.', opties: shuffle(list.map((d) => fmt(d))), antwoord: sorted.map((d) => fmt(d)) };
      },
      controleer(vraag, invoer) {
        const order = invoer; // lijst met teksten in de gekozen volgorde
        if (order.join('|') === vraag.antwoord.join('|')) return { goed: true };
        const value = (t) => dec(t.replace(/ /g, '').replace(',', '.'));
        const big = (d) => d.digits * 10n ** BigInt(6 - d.scale);
        for (let i = 0; i < order.length - 1; i += 1) {
          const a = value(order[i]); const b = value(order[i + 1]);
          if (big(a) > big(b)) {
            if (a.scale > b.scale) return { goed: false, fout: 'langer', uitleg: `${order[i]} heeft meer cijfers achter de komma, maar is níet groter dan ${order[i + 1]}. Vul aan met nullen en vergelijk cijfer voor cijfer.` };
            return { goed: false, fout: 'vergelijk', uitleg: `${order[i]} is groter dan ${order[i + 1]}. Vergelijk eerst de tienden, dan de honderdsten.` };
          }
        }
        return { goed: false, fout: 'vergelijk', uitleg: 'Vergelijk cijfer voor cijfer: eerst de gehelen, dan de tienden, dan de honderdsten.' };
      }
    },

    komma: {
      titel: 'Komma-schuiver', icoon: '↔️', leerdoel: 'Komma verschuiven',
      uitleg: {
        titel: 'Keer en gedeeld door 10, 100 en 1000',
        stappen: [
          'Keer 10, 100 of 1000: de komma schuift 1, 2 of 3 plaatsen naar rechts. Het getal wordt groter.',
          'Gedeeld door 10, 100 of 1000: de komma schuift 1, 2 of 3 plaatsen naar links. Het getal wordt kleiner.',
          'Tel de nullen: 1000 heeft 3 nullen, dus 3 plaatsen. Zijn er te weinig cijfers? Vul aan met nullen.'
        ],
        voorbeeld: '3,58 × 1000 = 3580 · 1,4 : 100 = 0,014',
        valkuil: 'Bij keer wordt het getal groter, bij gedeeld door kleiner. Controleer of je de goede kant op bent geschoven.'
      },
      vraag() {
        const scale = pick([1, 2, 2, 3]);
        const d = { digits: BigInt(randInt(1, 99) * 10 ** scale + randInt(1, 10 ** scale - 1)), scale };
        if (Math.random() < 0.3) d.digits = BigInt(randInt(1, 10 ** scale - 1)); // 0,…
        const k = pick([1, 2, 3]);
        const times = Math.random() < 0.55;
        const factor = 10 ** k;
        const correct = shift(d, times ? k : -k);
        return { soort: 'getal', tekst: `${fmt(d)} ${times ? '×' : ':'} ${fmt(dec(String(factor)))} =`, d, k, times, antwoord: correct, toon: fmt(correct) };
      },
      controleer(vraag, invoer) {
        const p = parseInput(invoer);
        if (!p) return { leeg: true };
        if (same(p.value, vraag.antwoord)) return { goed: true };
        const k = vraag.k; const sign = vraag.times ? 1 : -1;
        if (same(p.value, shift(vraag.d, -sign * k))) return { goed: false, fout: 'richting', uitleg: `Je hebt de komma de verkeerde kant op geschoven. Bij ${vraag.times ? 'keer' : 'gedeeld door'} wordt het getal ${vraag.times ? 'groter: naar rechts' : 'kleiner: naar links'}.` };
        if (same(p.value, shift(vraag.d, sign * (k - 1))) || same(p.value, shift(vraag.d, sign * (k + 1)))) return { goed: false, fout: 'plaatsen', uitleg: `${fmt(dec(String(10 ** k)))} heeft ${k} ${k === 1 ? 'nul' : 'nullen'}, dus de komma schuift ${k} ${k === 1 ? 'plaats' : 'plaatsen'}.` };
        const digitsOnly = String(vraag.d.digits);
        if (vraag.times && String(p.value.digits) === digitsOnly && p.value.scale === 0) return { goed: false, fout: 'nullen', uitleg: 'Je bent nullen vergeten. Zijn er te weinig cijfers achter de komma? Vul dan aan met nullen.' };
        return { goed: false, fout: 'anders', uitleg: `Schuif de komma ${k} ${k === 1 ? 'plaats' : 'plaatsen'} naar ${vraag.times ? 'rechts' : 'links'}.` };
      }
    },

    afronden: {
      titel: 'Afrondrace', icoon: '🎯', leerdoel: 'Afronden',
      uitleg: {
        titel: 'Afronden',
        stappen: [
          'Zoek het cijfer waarop je moet afronden.',
          'Kijk naar het cijfer daar direct ná. Is dat 5 of hoger? Dan gaat jouw cijfer 1 omhoog. Is het 4 of lager? Dan blijft het staan.',
          'Op één decimaal schrijf je ook een nul op: 8,03 wordt 8,0.',
          'Grote getallen: op duizendtallen wordt 3 785 263 → 3 785 000. De nullen blijven staan.'
        ],
        voorbeeld: '10,627 → op één decimaal 10,6 · op twee decimalen 10,63 · op gehelen 11',
        valkuil: 'Niet gewoon afknippen: kijk altijd naar het cijfer erna.'
      },
      vraag() {
        if (Math.random() < 0.35) {
          const n = { digits: BigInt(randInt(1, 99)) * 100000n + BigInt(randInt(0, 99999)), scale: 0 };
          const [places, naam] = pick([[-3, 'duizendtallen'], [-4, 'tienduizendtallen'], [-5, 'honderdduizendtallen'], [-6, 'miljoenen']]);
          if (places === -6 && n.digits < 1000000n) n.digits += 3000000n;
          const correct = round(n, places);
          return { soort: 'getal', tekst: `Rond ${fmt(n)} af op ${naam}.`, n, places, antwoord: correct, toon: fmt(correct), groot: true };
        }
        const scale = pick([3, 3, 4]);
        const n = { digits: BigInt(randInt(0, 40)) * 10n ** BigInt(scale) + BigInt(randInt(1, 10 ** scale - 1)), scale };
        const places = pick([0, 1, 1, 2, 2]);
        const correct = round(n, places);
        const naam = places === 0 ? 'een geheel getal' : places === 1 ? 'één decimaal' : 'twee decimalen';
        return { soort: 'getal', tekst: `Rond ${fmt(n)} af op ${naam}.`, n, places, antwoord: correct, toon: fmt(correct, places), decimals: places };
      },
      controleer(vraag, invoer) {
        const p = parseInput(invoer);
        if (!p) return { leeg: true };
        const goedGetal = same(p.value, vraag.antwoord);
        if (goedGetal && !vraag.groot && p.decimals !== vraag.decimals) return { goed: false, fout: 'nul', uitleg: `Het getal klopt, maar op ${vraag.decimals === 1 ? 'één decimaal' : vraag.decimals + ' decimalen'} schrijf je ${vraag.toon}: ook de nul aan het eind hoort erbij.` };
        if (goedGetal) return { goed: true };
        const knip = round(vraag.n, vraag.places, 'knip');
        if (same(p.value, knip)) return { goed: false, fout: 'afknippen', uitleg: 'Je hebt het getal afgeknipt. Kijk naar het cijfer erna: is dat 5 of hoger, dan ga je 1 omhoog.' };
        if (vraag.groot && same(shift(p.value, -vraag.places), vraag.antwoord)) return { goed: false, fout: 'nullen', uitleg: `Bij afronden op ${vraag.tekst.split(' op ')[1].replace('.', '')} blijven de nullen staan: ${vraag.toon}.` };
        if (same(p.value, round(vraag.n, vraag.places + 1)) || same(p.value, round(vraag.n, vraag.places - 1))) return { goed: false, fout: 'plek', uitleg: 'Je hebt op de verkeerde plek afgerond. Zoek eerst het cijfer waarop je moet afronden.' };
        return { goed: false, fout: 'anders', uitleg: 'Zoek het cijfer waarop je afrondt en kijk naar het cijfer erna.' };
      }
    },

    cijferwaarde: {
      titel: 'Cijferwaarde', icoon: '🔢', leerdoel: 'Waarde van cijfers',
      uitleg: {
        titel: 'De waarde van een cijfer',
        stappen: [
          'Elk cijfer heeft een plek: eenheden, tientallen, honderdtallen, duizendtallen … en achter de komma tienden, honderdsten, duizendsten.',
          'De waarde is het cijfer keer zijn plek. In 24 690,571 is de 2 twintigduizend (20 000) waard en de 7 zeven honderdste (0,07).',
          'Nullen achter een decimaal getal veranderen niets: 3,89 = 3,890.'
        ],
        valkuil: 'Noem niet alleen het cijfer, maar ook wat het waard is.'
      },
      vraag() {
        const intDigits = randInt(3, 5); const fracDigits = randInt(1, 3);
        const digits = Array.from({ length: intDigits + fracDigits }, (_, i) => (i === 0 ? randInt(1, 9) : randInt(0, 9)));
        const d = { digits: BigInt(digits.join('')), scale: fracDigits };
        const candidates = digits.map((digit, index) => ({ digit, index })).filter((item) => item.digit > 0);
        const used = new Map(); candidates.forEach((item) => used.set(item.digit, (used.get(item.digit) || 0) + 1));
        const unique = candidates.filter((item) => used.get(item.digit) === 1);
        const target = pick(unique.length ? unique : candidates);
        const power = intDigits - 1 - target.index; // 10^power
        const value = power >= 0 ? { digits: BigInt(target.digit) * 10n ** BigInt(power), scale: 0 } : { digits: BigInt(target.digit), scale: -power };
        return { soort: 'getal', tekst: `Welke waarde heeft de ${target.digit} in ${fmt(d)}?`, digit: target.digit, power, antwoord: value, toon: fmt(value) };
      },
      controleer(vraag, invoer) {
        const p = parseInput(invoer);
        if (!p) return { leeg: true };
        if (same(p.value, vraag.antwoord)) return { goed: true };
        if (same(p.value, dec(String(vraag.digit)))) return { goed: false, fout: 'cijfer', uitleg: `Je noemt het cijfer, niet de waarde. Op welke plek staat de ${vraag.digit}?` };
        if (same(p.value, shift(vraag.antwoord, 1)) || same(p.value, shift(vraag.antwoord, -1))) return { goed: false, fout: 'plek', uitleg: 'Bijna: je zit één plek ernaast. Tel de plekken vanaf de komma.' };
        return { goed: false, fout: 'anders', uitleg: 'Bepaal eerst de plek van het cijfer: tienden, honderdsten, tientallen, honderdtallen …' };
      }
    }
  };

  // ---------- expertlevels (verdieping): pas open met 3 sterren op alle minigames van de wereld ----------
  const puzzel = (maak) => ({ vraag: maak });
  const getalCheck = (vraag, invoer, extra = []) => {
    const p = parseInput(invoer);
    if (!p) return { leeg: true };
    if (same(p.value, vraag.antwoord)) return { goed: true };
    for (const [value, fout, uitleg] of extra) if (value && same(p.value, value)) return { goed: false, fout, uitleg };
    return { goed: false, fout: 'expert', uitleg: vraag.uitleg };
  };
  GAMES.expert41hv = {
    titel: 'Expertlevel 4.1', icoon: '🧠', leerdoel: 'Verdieping', expert: true, vragen: 6,
    uitleg: {
      titel: 'Expertlevel: puzzelen met decimalen',
      stappen: [
        'Deze vragen staan niet zo in het boek: je moet zelf een aanpak bedenken.',
        'Maak een tekening van een getallenlijn of schrijf de getallen met evenveel decimalen onder elkaar.',
        'Je mag kladpapier gebruiken. Een rekenmachine heb je niet nodig.'
      ],
      valkuil: 'Lees de vraag twee keer: staat er kleinste of grootste, tussen of precies midden?'
    },
    vraag() {
      const soort = pick(['midden', 'tussen', 'keten', 'afrondterug']);
      if (soort === 'midden') {
        const a = randInt(10, 80); const step = pick([1, 3, 5, 7]);
        const lo = { digits: BigInt(a), scale: 1 }; const hi = { digits: BigInt(a * 10 + step * 5), scale: 2 };
        const mid = { digits: BigInt(a * 100 + step * 25), scale: 3 };
        return { soort: 'getal', tekst: `Welk getal ligt precies in het midden tussen ${fmt(lo, 1)} en ${fmt(hi, 2)}?`, antwoord: mid, toon: fmt(mid),
          uitleg: `Schrijf beide getallen met drie decimalen: ${fmt(lo, 3)} en ${fmt(hi, 3)}. Het verschil is ${fmt({ digits: BigInt(step * 50), scale: 3 })}; de helft daarvan tel je bij het kleinste getal op.`, controleer: getalCheck };
      }
      if (soort === 'tussen') {
        const a = randInt(10, 95); const gap = pick([1, 1, 2]);
        const lo = { digits: BigInt(a), scale: 1 }; const hi = { digits: BigInt(a + gap), scale: 1 };
        const count = gap * 10 - 1;
        return { soort: 'getal', tekst: `Hoeveel getallen met precies twee decimalen liggen er tussen ${fmt(lo)} en ${fmt(hi)}? (${fmt(lo)} en ${fmt(hi)} tellen niet mee.)`, antwoord: dec(String(count)), toon: String(count),
          uitleg: `Schrijf ${fmt(lo, 2)} en ${fmt(hi, 2)}. Daartussen zitten ${fmt({ digits: BigInt(a * 10 + 1), scale: 2 })}, ${fmt({ digits: BigInt(a * 10 + 2), scale: 2 })}, … tot en met ${fmt({ digits: BigInt((a + gap) * 10 - 1), scale: 2 })}.`,
          controleer: (v, i) => getalCheck(v, i, [[dec(String(count + 1)), 'grens', 'Bijna: let op, de getallen zelf tellen niet mee.'], [dec(String(gap * 10 + 1)), 'grens', 'Bijna: let op, de getallen zelf tellen niet mee.']]) };
      }
      if (soort === 'keten') {
        const d = { digits: BigInt(randInt(11, 99)), scale: 1 };
        const k1 = pick([2, 3]); const k2 = pick([1, 2, 3].filter((k) => k !== k1));
        const result = shift(shift(d, k1), -k2);
        return { soort: 'getal', tekst: `${fmt(d)} × ${fmt(dec(String(10 ** k1)))} : ${fmt(dec(String(10 ** k2)))} =`, antwoord: result, toon: fmt(result),
          uitleg: `Eerst ${k1} plaatsen naar rechts, daarna ${k2} naar links. Samen schuift de komma ${Math.abs(k1 - k2)} ${Math.abs(k1 - k2) === 1 ? 'plaats' : 'plaatsen'} naar ${k1 >= k2 ? 'rechts' : 'links'}.`, controleer: getalCheck };
      }
      const target = { digits: BigInt(randInt(11, 99)), scale: 1 };
      const smallest = Math.random() < 0.5;
      const answer = smallest ? { digits: target.digits * 10n - 5n, scale: 2 } : { digits: target.digits * 10n + 4n, scale: 2 };
      return { soort: 'getal', tekst: `Wat is het ${smallest ? 'kleinste' : 'grootste'} getal met twee decimalen dat afgerond op één decimaal ${fmt(target, 1)} wordt?`, antwoord: answer, toon: fmt(answer),
        uitleg: smallest ? `Vanaf ${fmt(answer)} rond je naar boven af op ${fmt(target, 1)}. Een getal lager (${fmt({ digits: answer.digits - 1n, scale: 2 })}) wordt nog ${fmt({ digits: target.digits - 1n, scale: 1 }, 1)}.`
          : `Tot en met ${fmt(answer)} rond je naar beneden af op ${fmt(target, 1)}. Bij ${fmt({ digits: answer.digits + 1n, scale: 2 })} ga je al naar ${fmt({ digits: target.digits + 1n, scale: 1 }, 1)}.`,
        controleer: (v, i) => getalCheck(v, i, [[smallest ? { digits: target.digits * 10n - 4n, scale: 2 } : { digits: target.digits * 10n + 5n, scale: 2 }, 'grens', 'Bijna! Kijk nog eens naar de grens: bij een 5 ga je naar boven.']]) };
    },
    controleer(vraag, invoer) { return vraag.controleer(vraag, invoer); }
  };
  GAMES.expert41mh = {
    titel: 'Expertlevel 4.1', icoon: '🧠', leerdoel: 'Verdieping', expert: true, vragen: 6,
    uitleg: {
      titel: 'Expertlevel: puzzelen met cijfers',
      stappen: [
        'Deze vragen zijn lastiger: je moet zelf een aanpak bedenken.',
        'Schrijf het getal op en zet onder elk cijfer zijn plek: T (tientallen), E (eenheden), t (tienden), h (honderdsten).',
        'Kladpapier mag, een rekenmachine heb je niet nodig.'
      ],
      valkuil: 'Lees goed: wordt er gevraagd naar het getal, de waarde of hoeveel keer zo groot?'
    },
    vraag() {
      const soort = pick(['bouw', 'keergroot', 'plus', 'midden']);
      if (soort === 'bouw') {
        const T = randInt(1, 9); const t = randInt(1, 9); const h = randInt(1, 9);
        const answer = { digits: BigInt(T * 1000 + t * 10 + h), scale: 2 };
        return { soort: 'getal', tekst: `Schrijf het getal met ${T} ${T === 1 ? 'tiental' : 'tientallen'}, ${t} ${t === 1 ? 'tiende' : 'tienden'} en ${h} ${h === 1 ? 'honderdste' : 'honderdsten'}.`, antwoord: answer, toon: fmt(answer),
          uitleg: `Tientallen staan vóór de eenheden: ${T}0. Daarna komma, tienden en honderdsten: ${fmt(answer)}.`,
          controleer: (v, i) => getalCheck(v, i, [[{ digits: BigInt(T * 100 + t * 10 + h), scale: 2 }, 'plek', 'Je hebt de tientallen als eenheden geschreven. Een tiental is 10.']]) };
      }
      if (soort === 'keergroot') {
        const digit = randInt(1, 9); const gap = pick([1, 2, 3]);
        const left = randInt(0, 1); // positie van de linker cijfer
        const text = left ? `${digit}${'0'.repeat(gap - 1)}${digit}` : `${digit},${'0'.repeat(gap - 1)}${digit}`;
        const shown = left ? text : text;
        const answer = dec(String(10 ** gap));
        return { soort: 'getal', tekst: `In ${shown} staat twee keer een ${digit}. Hoeveel keer zo groot is de waarde van de linker ${digit} als die van de rechter ${digit}?`, antwoord: answer, toon: fmt(answer),
          uitleg: `Elke plek naar links is 10 keer zo groot. De cijfers staan ${gap} ${gap === 1 ? 'plek' : 'plekken'} uit elkaar, dus ${gap === 1 ? '10' : gap === 2 ? '10 × 10 = 100' : '10 × 10 × 10 = 1000'}.`, controleer: getalCheck };
      }
      if (soort === 'plus') {
        const whole = randInt(2, 19);
        const [step, naam] = pick([[1, 'een honderdste'], [10, 'een tiende']]);
        const start = { digits: BigInt(whole * 100 - step), scale: 2 };
        const answer = { digits: BigInt(whole * 100), scale: 2 };
        return { soort: 'getal', tekst: `Welk getal is ${naam} groter dan ${fmt(start)}?`, antwoord: answer, toon: fmt(answer),
          uitleg: `${naam === 'een honderdste' ? '0,01' : '0,1'} erbij: ${fmt(start)} + ${naam === 'een honderdste' ? '0,01' : '0,1'} = ${fmt(answer)}. Let op de overgang naar het volgende hele getal.`,
          controleer: (v, i) => getalCheck(v, i, [[{ digits: BigInt(whole * 100 - step + (step === 1 ? 10 : 1)), scale: 2 }, 'plek', 'Je hebt op de verkeerde plek opgeteld. Tienden staan direct na de komma, honderdsten daarna.']]) };
      }
      const a = randInt(2, 30);
      const lo = { digits: BigInt(a * 10), scale: 1 }; const hi = { digits: BigInt(a * 10 + 1), scale: 1 };
      const mid = { digits: BigInt(a * 100 + 5), scale: 2 };
      return { soort: 'getal', tekst: `Welk getal ligt precies in het midden tussen ${fmt(lo, 1)} en ${fmt(hi, 1)}?`, antwoord: mid, toon: fmt(mid),
        uitleg: `Schrijf ze met twee decimalen: ${fmt(lo, 2)} en ${fmt(hi, 2)}. Precies in het midden ligt ${fmt(mid)}.`, controleer: getalCheck };
    },
    controleer(vraag, invoer) { return vraag.controleer(vraag, invoer); }
  };

  // ---------- werelden per niveau ----------
  const WERELDEN = {
    '1HV': [
      { id: '41', nr: '4.1', titel: 'Decimale getallen', wezen: 'kommakruiper', kleur: '#1aa59a', games: ['volgorde', 'komma', 'afronden'], expert: 'expert41hv' },
      { id: '43', nr: '4.3', titel: 'Rekenen in de praktijk', wezen: 'muntmol', kleur: '#a0522d', games: [], binnenkort: true },
      { id: '44', nr: '4.4', titel: 'Procenten', wezen: 'procentpad', kleur: '#2b3fc4', games: [], binnenkort: true },
      { id: '45', nr: '4.5', titel: 'Evenredig en omgekeerd evenredig', wezen: 'balansbok', kleur: '#8a3fd1', games: [], binnenkort: true }
    ],
    '1MH': [
      { id: '41', nr: '4.1', titel: 'Waarde cijfers', wezen: 'kommakruiper', kleur: '#1aa59a', games: ['cijferwaarde', 'volgorde'], expert: 'expert41mh' },
      { id: '42', nr: '4.2', titel: 'Afronden', wezen: 'rondol', kleur: '#d19a12', games: [], binnenkort: true },
      { id: '43', nr: '4.3', titel: 'Afronden in de praktijk', wezen: 'muntmol', kleur: '#a0522d', games: [], binnenkort: true },
      { id: '44', nr: '4.4', titel: 'Verhoudingstabel', wezen: 'rijtjesrups', kleur: '#5f9e1a', games: [], binnenkort: true },
      { id: '45', nr: '4.5', titel: 'Procenten', wezen: 'procentpad', kleur: '#2b3fc4', games: [], binnenkort: true }
    ]
  };
  const NIVEAUS = { '1HV': '1 havo/vwo en 1 vwo', '1MH': '1 mavo/havo' };

  // Vaste volgorde van alle minigames (voor de bewaarcode): nieuwe games komen er altijd achteraan bij
  const SLOTS = ['1HV:41:volgorde', '1HV:41:komma', '1HV:41:afronden', '1MH:41:cijferwaarde', '1MH:41:volgorde', '1HV:41:expert41hv', '1MH:41:expert41mh'];

  // Wezens van Getaleiland: elk onderwerp heeft een eigen wezen dat meegroeit (x/y = plek op de kaart in %)
  const WEZENS = {
    kommakruiper: { naam: 'Kommakruiper', gebied: 'het Kommamoeras', x: 38, y: 24 },
    rondol: { naam: 'Rondol', gebied: 'de Rolheuvels', x: 64, y: 20 },
    muntmol: { naam: 'Muntmol', gebied: 'de Muntmarkt', x: 82, y: 42 },
    rijtjesrups: { naam: 'Rijtjesrups', gebied: 'de Rijtjestuin', x: 70, y: 70 },
    procentpad: { naam: 'Procentpad', gebied: 'de Procentvijver', x: 29, y: 72 },
    balansbok: { naam: 'Balansbok', gebied: 'de Balansbergen', x: 14, y: 40 }
  };
  const VORMEN = [
    { key: 'ei', naam: 'ei' }, { key: 'baby', naam: 'baby' }, { key: 'tiener', naam: 'tiener' }, { key: 'stoer', naam: 'stoere vorm' }
  ];

  window.OEFEN = { WEZENS, VORMEN, GAMES, WERELDEN, NIVEAUS, SLOTS, helpers: { dec, fmt, parseInput, same, round, shift, num } };
})();
