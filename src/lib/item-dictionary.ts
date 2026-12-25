const groceryWords = `
  Almond Anise Atta Baking Barley Basmati Beans Black Bottle Box Brown Butter
  Can Cardamom Cashew Chickpea Chili Chilli Cinnamon Clove Cloves Coconut Coffee
  Coriander Corn Cornflour Crushed Cumin Curry Dhal Dry Fennel Fenugreek Fish
  Flakes Flour Garlic Ginger Gram Green Ground Jaggery Lentils Masala Milk
  Mustard Nutmeg Oil Onion Packet Paprika Paste Peanut Pepper Pieces Powder
  Red Rice Roasted Salt Seed Seeds Sesame Spice Spices Sugar Tamarind Tea
  Tin Turmeric Wheat White Whole Yellow
`.trim().split(/\s+/);

function distance(left: string, right: string) {
  const row = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (const letter of left) {
    let diagonal = row[0]!;
    row[0] = diagonal + 1;
    for (let i = 1; i <= right.length; i++) {
      const above = row[i]!;
      row[i] = Math.min(above + 1, row[i - 1]! + 1, diagonal + Number(letter !== right[i - 1]));
      diagonal = above;
    }
  }
  return row[right.length]!;
}

export function suggestItemNames(name: string, products: { name: string }[]) {
  const word = name.match(/[a-z]+$/i)?.[0]?.toLowerCase();
  if (!word || word.length < 2) return [];
  const prefix = name.slice(0, -word.length);
  const words = new Set([...groceryWords, ...products.flatMap(p => p.name.match(/[a-z]+/gi) ?? [])]);
  const matches: { value: string; score: number }[] = [];
  for (const candidate of words) {
    const lower = candidate.toLowerCase();
    if (lower === word) continue;
    const score = lower.startsWith(word) ? 0 : distance(word, lower);
    if (score === 0 || (word.length >= 3 && score <= (word.length >= 5 ? 2 : 1))) {
      matches.push({ value: prefix + candidate, score });
    }
  }
  return matches.sort((a, b) => a.score - b.score).slice(0, 4).map(match => match.value);
}
