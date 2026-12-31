'use strict';
// Run: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/vendor/tonal.min.js'), 'utf8') + ';this.Tonal = Tonal;', ctx);
const Tonal = ctx.Tonal;
const E = require('../js/engine.js')(Tonal);

const names = (s, t) => E.fromParts(s[0], s.slice(1), t).notes.join(' ');

test('enharmonic spelling is preserved (C ≠ B#)', () => {
  assert.equal(names('C', ''), 'C E G');
  assert.equal(names('B#', ''), 'B# D## F##');
  assert.equal(names('Db', ''), 'Db F Ab');
  assert.equal(names('C#', ''), 'C# E# G#');
  assert.equal(names('Cb', 'maj7'), 'Cb Eb Gb Bb');
  assert.equal(names('E#', 'm7b5'), 'E# G# B D#');
  assert.equal(names('F', 'dim7'), 'F Ab Cb Ebb');
  assert.equal(names('G##', ''), 'G## B## D##');
  assert.equal(names('Dbb', 'm'), 'Dbb Fbb Abb');
});

test('same keys, different names', () => {
  const a = E.fromParts('C', '', ''), b = E.fromParts('B', '#', '');
  assert.deepEqual(a.keys.map((k) => k.midi % 12), b.keys.map((k) => k.midi % 12));
  assert.notDeepEqual(a.notes, b.notes);
  assert.ok(a.enharmonic.some((e) => e.name === 'B#'));
});

test('all 13 types × 35 spelled roots: letters, semitones, key range', () => {
  const FORMULA = { '': [0, 4, 7], m: [0, 3, 7], dim: [0, 3, 6], aug: [0, 4, 8], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], sus2: [0, 2, 7], sus4: [0, 5, 7], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], dim7: [0, 3, 6, 9], m7b5: [0, 3, 6, 10] };
  const LETTER_STEPS = { '': [0, 2, 4], m: [0, 2, 4], dim: [0, 2, 4], aug: [0, 2, 4], 7: [0, 2, 4, 6], maj7: [0, 2, 4, 6], m7: [0, 2, 4, 6], sus2: [0, 1, 4], sus4: [0, 3, 4], 6: [0, 2, 4, 5], m6: [0, 2, 4, 5], dim7: [0, 2, 4, 6], m7b5: [0, 2, 4, 6] };
  let count = 0;
  for (const l of E.LETTERS) for (const a of E.ACCIDENTALS) for (const t of E.TYPES) {
    const c = E.fromParts(l, a, t.suffix);
    assert.ok(c, `${l}${a}${t.suffix}`);
    const rootChroma = Tonal.Note.get(l + a).chroma;
    c.notes.forEach((n, i) => {
      assert.equal(Tonal.Note.get(n).chroma, (rootChroma + FORMULA[t.suffix][i]) % 12, `${c.name} note ${n}`);
      assert.equal(Tonal.Note.get(n).letter, E.LETTERS[(E.LETTERS.indexOf(l) + LETTER_STEPS[t.suffix][i]) % 7], `${c.name} letter of ${n}`);
    });
    const midis = c.keys.map((k) => k.midi);
    assert.equal(new Set(midis).size, midis.length, `${c.name} duplicate keys`);
    midis.forEach((m, i) => {
      assert.ok(m >= c.keyLow && m <= c.keyHigh, `${c.name} key ${m} out of range`);
      assert.equal(m % 12, (rootChroma + FORMULA[t.suffix][i]) % 12);
    });
    count++;
  }
  assert.equal(count, 5 * 7 * 13);
});

test('parsing', () => {
  const ok = (s) => { const r = E.parse(s); assert.ok(r.ok, s); return r.chord; };
  assert.equal(ok('C#m7').notes.join(' '), 'C# E G# B');
  assert.equal(ok('Bbmaj7').name, 'Bbmaj7');
  assert.equal(ok('bb').name, 'Bb');
  assert.equal(ok('F##dim').notes.join(' '), 'F## A# C#');
  assert.equal(ok('Ebb').name, 'Ebb');
  assert.equal(ok('Cø').name, 'Cm7b5');
  assert.equal(ok('CΔ').name, 'Cmaj7');
  assert.equal(ok('C♯m').name, 'C#m');
  assert.equal(ok('D-7').name, 'Dm7');
  assert.equal(ok('Gsus').name, 'Gsus4');
  assert.equal(ok('C9').name, 'C9');
  for (const bad of ['', 'H', 'Cfoo', 'C/H', 'x'.repeat(40), '123']) assert.equal(E.parse(bad).ok, false, bad);
});

test('name round-trips through parse (URL stability)', () => {
  for (const l of E.LETTERS) for (const a of E.ACCIDENTALS) for (const t of E.TYPES) {
    const c = E.fromParts(l, a, t.suffix);
    const back = E.parse(c.name);
    assert.ok(back.ok, c.name);
    assert.equal(back.chord.name, c.name);
  }
});


test('manual chord aliases survive serialization without changing notes', () => {
  for (const type of Tonal.ChordType.all()) for (const l of E.LETTERS) for (const a of E.ACCIDENTALS) {
    const c = E.build(l + a, type.aliases[0]);
    const back = E.build(c.root, c.tonal);
    assert.equal(back.name, c.name);
    assert.equal(back.notes.join(' '), c.notes.join(' '));
    const parsed = E.parse(c.name);
    assert.ok(parsed.ok, c.name);
    assert.equal(parsed.chord.notes.join(' '), c.notes.join(' '), c.name);
  }
  assert.equal(E.parse('CmMaj7').chord.name, 'CmM7');
  assert.equal(E.parse('C7b9sus').chord.notes.join(' '), 'C F G Bb Db');
});

test('compact keyboard preserves actual ascending voicing', () => {
  for (const type of Tonal.ChordType.all()) for (const l of E.LETTERS) for (const a of E.ACCIDENTALS) {
    const c = E.build(l + a, type.aliases[0]);
    c.keys.forEach((k, i) => {
      assert.equal(k.midi, 60 + Tonal.Note.chroma(c.root) + Tonal.Interval.semitones(c.intervals[i]));
      assert.ok(k.midi >= c.keyLow && k.midi <= c.keyHigh);
    });
    assert.ok([0,2,4,5,7,9,11].includes(c.keyLow % 12));
    assert.ok([0,2,4,5,7,9,11].includes(c.keyHigh % 12));
  }
  assert.equal(E.parse('C').chord.keyHigh - E.parse('C').chord.keyLow, 7);
  assert.deepEqual(Array.from(E.parse('B13').chord.keys, k => k.midi), [71,75,78,81,85,92]);
});

// Independent arithmetic oracle: letter distance and accidental displacement.
test('all 107 chord types × 35 roots: independent spelling, labels and enharmonic names', () => {
  const natural = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const pitch = n => natural[n[0]] + [...n.slice(1)].reduce((v, a) => v + (a === '#' ? 1 : -1), 0);
  const pc = n => ((pitch(n) % 12) + 12) % 12;
  let count = 0;
  for (const type of Tonal.ChordType.all()) for (const letter of E.LETTERS) for (const acc of E.ACCIDENTALS) {
    const c = E.build(letter + acc, type.aliases[0]);
    assert.ok(c);
    c.intervals.forEach((iv, i) => {
      const [, number, quality] = iv.match(/^(\d+)(P|M|m|A+|d+)$/);
      const num = Number(number), degree = (num - 1) % 7;
      const perfect = [0, 3, 4].includes(degree);
      let offset = quality === 'm' ? -1 : quality[0] === 'A' ? quality.length : quality[0] === 'd' ? -quality.length - (perfect ? 0 : 1) : 0;
      const semitones = [0, 2, 4, 5, 7, 9, 11][degree] + 12 * Math.floor((num - 1) / 7) + offset;
      assert.equal(pc(c.notes[i]), (pc(c.root) + semitones) % 12, c.name + ' pitch');
      assert.equal(c.notes[i][0], E.LETTERS[(E.LETTERS.indexOf(letter) + num - 1) % 7], c.name + ' letter');
      assert.equal(c.keys[i].midi, 60 + pc(c.root) + semitones, c.name + ' keyboard');
      const degreeText = (offset < 0 ? '♭'.repeat(-offset) : '♯'.repeat(offset)) + num;
      assert.equal(c.degrees[i], degreeText, c.name + ' degree');
      assert.ok(!E.noteLabel(c.notes[i], 'sol').includes('undefined'), c.name + ' solfege');
      assert.ok(!E.noteHebrewFull(c.notes[i]).includes('undefined'), c.name + ' spoken');
    });
    for (const alt of c.enharmonic) {
      const parsed = E.parse(alt.name);
      assert.ok(parsed.ok, alt.name);
      assert.equal(parsed.chord.notes.join(' '), alt.notes.join(' '), alt.name);
      assert.deepEqual(alt.notes.map(pc), c.notes.map(pc), c.name + ' = ' + alt.name);
      assert.ok(alt.notes.every(n => n.slice(1).length <= 2));
    }
    count++;
  }
  assert.equal(count, Tonal.ChordType.all().length * 35);
});

test('double-accidental equivalents and rare spellings stay readable', () => {
  assert.ok(E.parse('C').chord.enharmonic.some(c => c.name === 'Dbb'));
  assert.ok(E.parse('Dbb').chord.enharmonic.some(c => c.name === 'C'));
  assert.equal(E.noteLabel('D###', 'sol'), 'רה♯♯♯');
  assert.equal(E.noteHebrewFull('D###'), 'רה דיאז פי 3');
  assert.equal(E.noteLabel('Bbbb', 'sol'), 'סי♭♭♭');
  assert.equal(E.noteHebrewFull('Bbbb'), 'סי במול פי 3');
  assert.equal(E.parse('G##aug').chord.notes.join(' '), 'G## B## D###');
});


test('catalog covers all Tonal chord types exactly once and keeps important chords discoverable', () => {
  const all = Tonal.ChordType.all();
  assert.equal(E.CATALOG.length, all.length);
  assert.equal(new Set(E.CATALOG.map(t => t.tonal)).size, all.length);
  assert.ok(E.CATALOG.every(t => ['basic', 'extended', 'rare'].includes(t.level)));
  assert.equal(E.CATALOG.filter(t => t.level === 'basic').length, 9);
  for (const alias of ['M','m','7','maj7','m7','sus2','sus4','dim','aug']) {
    const canonical = Tonal.Chord.getChord(alias, 'C').aliases[0];
    assert.equal(E.CATALOG.find(t => t.tonal === canonical).level, 'basic', alias);
  }
  for (const alias of ['9', 'maj9', 'm9', 'dim7', 'm7b5']) {
    const canonical = Tonal.Chord.getChord(alias, 'C').aliases[0];
    assert.equal(E.CATALOG.find(t => t.tonal === canonical).level, 'extended', alias);
  }
  for (const type of E.CATALOG) {
    const chord = E.build('C', type.tonal);
    assert.ok(chord, 'cannot select ' + type.tonal);
    assert.equal(chord.tonal, type.tonal);
  }
});

test('slash bass, spelling, keyboard order and link parameters', () => {
  for (const [name,pc] of [['C/E',4],['C/D',2],['F##m7/Bb',10],['Db/F##',7],['C6/9/E',4]]) {
    const {chord} = E.parse(name);
    assert.ok(chord,name);
    assert.equal(chord.keys[0].midi%12,pc);
    assert.ok(chord.keys[0].isBass);
    assert.ok(chord.keys.some(k=>k.isRoot));
    assert.equal(E.build(chord.root,chord.tonal,chord.bass).name,chord.name);
  }
  assert.equal(E.parse('C/B#').chord.name,'C');
  assert.equal(E.parse('F##m7').chord.name,'F##m7');
  for(const bad of ['C/','C/E/G','C/E###'])assert.equal(E.parse(bad).ok,false,bad);
});
test('guitar enharmonics and lowest note',async()=>{
 const {canonicalName,fingering,pitches}=await import('../src/voicing.js');
 const shapes=require('../src/shapes.json');
 assert.equal(canonicalName('F##m7'),'Gm7');
 assert.equal(canonicalName('Abb7/Cb'),'G7/B');
 assert.deepEqual(fingering('F##m7'),fingering('Gm7'));
 for(const [name,list] of Object.entries(shapes)){
   const bass=name.match(/\/([A-G]#?)$/)?.[1];
   if(!bass)continue;
   for(const [f] of list){
     const low=Math.min(...f.map((v,i)=>v<0?Infinity:v+[40,45,50,55,59,64][i]));
     assert.equal(pitches[low%12],bass,name);
   }
 }
});

test('guitar alternatives survive dictionary naming and contain no exact duplicates', async()=>{
  const {guitarShapes}=await import('../src/voicing.js')
  const catalogue=require('../src/shapes.json')
  for(const [name,entries] of Object.entries(catalogue)){
    const expected=new Set(entries.map(x=>JSON.stringify(x)))
    if(/^[A-G]#?sus4?$/.test(name))for(const entry of catalogue[name.endsWith("4")?name.slice(0,-1):name+"4"]||[])expected.add(JSON.stringify(entry))
    const unique=guitarShapes(name,catalogue)
    assert.equal(unique.length,expected.size,name)
    assert.deepEqual(new Set(unique.map(x=>JSON.stringify(x))),expected,name)
    const parsed=E.parse(name)
    if(parsed.ok&&expected.size>1)
      assert.ok(guitarShapes(parsed.chord.name,catalogue).length>1,name+' becomes '+parsed.chord.name)
  }
  for(const [a,b] of [['F##m7','Gm7'],['CMadd9','Cadd9'],['C6add9/G','C69/G'],['C7#5','Caug7']])
    assert.deepEqual(guitarShapes(a,catalogue),guitarShapes(b,catalogue))
})

test('compact keyboard keeps the bass, root and every chord tone',()=>{
 for(const [name,notes,midi] of [
  ['C','C E G',[60,64,67]],['C/E','E G C',[64,67,72]],['C/G','G C E',[67,72,76]],
  ['C7/E','E G Bb C',[64,67,70,72]],['C/D','D E G C',[62,64,67,72]],
  ['Cmaj7/B','B C E G',[71,72,76,79]],['C/F#','F# G C E',[66,67,72,76]]
 ]){
  const c=E.parse(name).chord
  assert.deepEqual(Array.from(c.keys,k=>k.midi),midi,name)
  assert.equal(c.keys.map(k=>k.note).join(' '),notes)
  assert.equal(c.keys.filter(k=>k.isBass).length,Number(name.includes('/')))
  assert.equal(c.keys.find(k=>k.isRoot).note,'C')
  for(const k of c.keys)if(c.notes.includes(k.note))assert.equal(k.degree,c.degrees[c.notes.indexOf(k.note)])
 }
})
