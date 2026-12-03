/**
 * Catálogo de matérias do Ensino Fundamental 1 (SESI / BNCC)
 * Reutiliza as imagens originais de Português, Ciências e Matemática
 * e adiciona ilustrações próprias para as demais disciplinas.
 */

export const MATERIAS_FUNDAMENTAL_1 = [
  {
    key: 'portugues',
    label: 'Português',
    disciplinaPadrao: 'PORTUGUÊS',
    imagem: './images/imagem-português.png',
    corPadrao: 'pink'
  },
  {
    key: 'ciencias',
    label: 'Ciências',
    disciplinaPadrao: 'CIÊNCIAS',
    imagem: './images/ciencias (2).png',
    corPadrao: 'green'
  },
  {
    key: 'matematica',
    label: 'Matemática',
    disciplinaPadrao: 'MATEMÁTICA',
    imagem: './images/imagem-matemática.png',
    corPadrao: 'yellow'
  },
  {
    key: 'historia',
    label: 'História',
    disciplinaPadrao: 'HISTÓRIA',
    imagem: './images/materias/historia.svg',
    corPadrao: 'orange'
  },
  {
    key: 'geografia',
    label: 'Geografia',
    disciplinaPadrao: 'GEOGRAFIA',
    imagem: './images/materias/geografia.svg',
    corPadrao: 'blue'
  },
  {
    key: 'artes',
    label: 'Artes',
    disciplinaPadrao: 'ARTES',
    imagem: './images/materias/artes.svg',
    corPadrao: 'purple'
  },
  {
    key: 'educacao_fisica',
    label: 'Educação Física',
    disciplinaPadrao: 'EDUCAÇÃO FÍSICA',
    imagem: './images/materias/educacao-fisica.svg',
    corPadrao: 'green'
  },
  {
    key: 'ingles',
    label: 'Inglês',
    disciplinaPadrao: 'INGLÊS',
    imagem: './images/materias/ingles.svg',
    corPadrao: 'blue'
  },
  {
    key: 'robotica',
    label: 'Robótica / Tecnologia',
    disciplinaPadrao: 'ROBÓTICA',
    imagem: './images/materias/robotica.svg',
    corPadrao: 'purple'
  },
  {
    key: 'musica',
    label: 'Música',
    disciplinaPadrao: 'MÚSICA',
    imagem: './images/materias/musica.svg',
    corPadrao: 'pink'
  },
  {
    key: 'leitura',
    label: 'Leitura / Biblioteca',
    disciplinaPadrao: 'LEITURA',
    imagem: './images/materias/leitura.svg',
    corPadrao: 'yellow'
  },
  {
    key: 'etica',
    label: 'Ética / Ensino Religioso',
    disciplinaPadrao: 'ÉTICA E CONVIVÊNCIA',
    imagem: './images/materias/etica.svg',
    corPadrao: 'pink'
  }
];

export const DIAS_SEMANA_AULAS = [
  { key: 'segunda', label: 'Segunda-feira', curto: 'Seg' },
  { key: 'terca', label: 'Terça-feira', curto: 'Ter' },
  { key: 'quarta', label: 'Quarta-feira', curto: 'Qua' },
  { key: 'quinta', label: 'Quinta-feira', curto: 'Qui' },
  { key: 'sexta', label: 'Sexta-feira', curto: 'Sex' }
];

export function getDiaSemanaAulaInfo(diaKey = 'segunda') {
  const found = DIAS_SEMANA_AULAS.find((d) => d.key === diaKey);
  return found || DIAS_SEMANA_AULAS[0];
}

export const CORES_CARD_AULA = [
  { key: 'pink', label: 'Rosa', hex: '#FFDDF4' },
  { key: 'green', label: 'Verde', hex: '#DCFCE7' },
  { key: 'yellow', label: 'Amarelo', hex: '#FEF08A' },
  { key: 'blue', label: 'Azul', hex: '#DBEAFE' },
  { key: 'purple', label: 'Lilás', hex: '#F3E8FF' },
  { key: 'orange', label: 'Laranja', hex: '#FFEDD5' }
];

function normalize(str = '') {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function getMateriaInfo(materiaKeyOrNome = '') {
  const norm = normalize(materiaKeyOrNome);
  if (!norm) return MATERIAS_FUNDAMENTAL_1[0];

  const exact = MATERIAS_FUNDAMENTAL_1.find(
    (m) => m.key === norm || normalize(m.label) === norm || normalize(m.disciplinaPadrao) === norm
  );
  if (exact) return exact;

  if (norm.includes('portug') || norm.includes('lingua')) return MATERIAS_FUNDAMENTAL_1[0];
  if (norm.includes('cienc')) return MATERIAS_FUNDAMENTAL_1[1];
  if (norm.includes('matem')) return MATERIAS_FUNDAMENTAL_1[2];
  if (norm.includes('hist')) return MATERIAS_FUNDAMENTAL_1[3];
  if (norm.includes('geog')) return MATERIAS_FUNDAMENTAL_1[4];
  if (norm.includes('art')) return MATERIAS_FUNDAMENTAL_1[5];
  if (norm.includes('fisic') || norm.includes('esport')) return MATERIAS_FUNDAMENTAL_1[6];
  if (norm.includes('ingl')) return MATERIAS_FUNDAMENTAL_1[7];
  if (norm.includes('robot') || norm.includes('tecnolog') || norm.includes('inform')) return MATERIAS_FUNDAMENTAL_1[8];
  if (norm.includes('music')) return MATERIAS_FUNDAMENTAL_1[9];
  if (norm.includes('leitur') || norm.includes('bibliot')) return MATERIAS_FUNDAMENTAL_1[10];
  if (norm.includes('etic') || norm.includes('relig') || norm.includes('conviv')) return MATERIAS_FUNDAMENTAL_1[11];

  return MATERIAS_FUNDAMENTAL_1[10]; // fallback: livros coloridos
}

export function getCorCardHex(corKey = 'pink') {
  const found = CORES_CARD_AULA.find((c) => c.key === corKey);
  return found ? found.hex : '#FFDDF4';
}
