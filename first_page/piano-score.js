// 根据用户提供的乐谱截图第 1 页整理，演奏右手声部。
// 每项为 [音名, 拍数]；一拍为四分音符，0.75/0.25 为附点八分/十六分音符。
export const pianoScore = {
  title: "星光下的梦想",
  part: "右手 · 第 1 页",
  tempo: 60,
  beatsPerBar: 2,
  measures: [
    [["Eb5", 0.5], ["Eb5", 0.5], ["G5", 0.75], ["Eb5", 0.25]], // 1
    [["D5", 0.5], ["D5", 0.5], ["G4", 1]], // 2
    [["C5", 0.5], ["C5", 0.5], ["Eb5", 0.75], ["C5", 0.25]], // 3
    [["Bb4", 2]], // 4
    [["Ab4", 0.5], ["Ab4", 0.5], ["C5", 0.75], ["Ab4", 0.25]], // 5
    [["G4", 0.5], ["C5", 0.5], ["Eb5", 1]], // 6
    [["Eb5", 0.5], ["C5", 0.5], ["D5", 0.5], ["Eb5", 0.5]], // 7
    [["D5", 1], ["G4", 1]], // 8
    [["Eb5", 0.5], ["Eb5", 0.5], ["G5", 0.75], ["Eb5", 0.25]], // 9
    [["D5", 0.5], ["D5", 0.5], ["G4", 1]], // 10
    [["C5", 0.5], ["C5", 0.5], ["Eb5", 0.75], ["C5", 0.25]], // 11
    [["Bb4", 2]], // 12
    [["Ab4", 0.5], ["Ab4", 0.5], ["C5", 0.5], ["Ab4", 0.5]], // 13
    [["G4", 0.5], ["C5", 0.5], ["Eb5", 1]], // 14
    [["Eb5", 0.5], ["G5", 0.5], ["D5", 0.75], ["G4", 0.25]], // 15
    [["C5", 2]], // 16
    [["E5", 1], ["C6", 0.75], ["Bb5", 0.25]], // 17：E5 为谱中的还原音
    [["Bb5", 0.75], ["Ab5", 0.25], ["Ab5", 1]], // 18
    [["Bb5", 0.5], ["F5", 0.5], ["Bb5", 0.5], ["C6", 0.5]], // 19
    [["G5", 2]], // 20
    [["G5", 0.75], ["F5", 0.25], ["F5", 0.75], ["F5", 0.25]], // 21
    [["F5", 0.75], ["Eb5", 0.25], ["Eb5", 0.75], ["Eb5", 0.25]], // 22
    [["Eb5", 0.5], ["C5", 0.5], ["F5", 0.75], ["G5", 0.25]], // 23
    [["D5", 2]], // 24
    [["Eb5", 0.5], ["Eb5", 0.5], ["G5", 0.75], ["Eb5", 0.25]], // 25
    [["D5", 0.5], ["D5", 0.5], ["G4", 1]], // 26
    [["C5", 0.5], ["C5", 0.5], ["Eb5", 0.75], ["C5", 0.25]], // 27
    [["Bb4", 2]], // 28
    [["Ab4", 0.5], ["Ab4", 0.5], ["C5", 0.75], ["Ab4", 0.25]], // 29
    [["G4", 0.5], ["C5", 0.5], ["Eb5", 1]], // 30
    [["Eb5", 0.5], ["G5", 0.5], ["D5", 0.75], ["G4", 0.25]], // 31
    [["C5", 2]], // 32
    [["Ab4", 0.5], ["Ab4", 0.5], ["C5", 0.75], ["Ab4", 0.25]], // 33
    [["G4", 0.5], ["C5", 0.5], ["Eb5", 1]] // 34
  ]
};

export function noteToMidi(note) {
  const match = /^([A-G])([b#]?)(-?\d+)$/.exec(note);
  if (!match) throw new Error(`无效音名：${note}`);
  const [, letter, accidental, octave] = match;
  const pitch = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[letter];
  const midi = (Number(octave) + 1) * 12 + pitch + (accidental === "b" ? -1 : accidental === "#" ? 1 : 0);
  if (midi < 0 || midi > 127) throw new RangeError(`音高超出 MIDI 范围：${note}`);
  return midi;
}

export function compileScore(score = pianoScore) {
  if (!(score.tempo > 0) || !(score.beatsPerBar > 0)) throw new Error("乐谱速度及每小节拍数必须大于 0。");
  const secondsPerBeat = 60 / score.tempo;
  const notes = [];
  let beat = 0;
  score.measures.forEach((measure, index) => {
    const length = measure.reduce((sum, [, beats]) => sum + beats, 0);
    if (Math.abs(length - score.beatsPerBar) > 1e-8) throw new Error(`第 ${index + 1} 小节拍数不正确。`);
    for (const [note, beats] of measure) {
      if (!(beats > 0)) throw new Error(`第 ${index + 1} 小节存在无效时值。`);
      notes.push({ note, midi: noteToMidi(note), at: beat * secondsPerBeat, duration: beats * secondsPerBeat, measure: index + 1 });
      beat += beats;
    }
  });
  return { notes, duration: beat * secondsPerBeat };
}
