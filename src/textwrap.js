// Coupure de lignes ; `measure` donne la largeur d'une chaîne (par défaut, sa longueur).
// Seules les espaces ordinaires coupent : les espaces insécables de typo() sont respectées.
export function wrap(text, maxWidth, measure = (s) => s.length) {
  const lines = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const word of para.split(' ').filter(Boolean)) {
      const candidate = line ? `${line} ${word}` : word;
      if (!line || measure(candidate) <= maxWidth) line = candidate;
      else { lines.push(line); line = word; }
    }
    lines.push(line);
  }
  return lines;
}
