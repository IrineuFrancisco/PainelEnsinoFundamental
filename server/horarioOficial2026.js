/**
 * Horário Oficial 2026 — Integral (Escola SESI de Osvaldo Cruz)
 * Turmas: 1º ano ('1') e 2º ano ('2') — Segunda a Sexta-feira.
 * Formato de cada entrada: [sala, dia_semana, periodo, ordem, materia, disciplina, horario, cor]
 */

export const SEED_VERSION_2026_FUND1 = 'horario_oficial_2026_fund1_v1';

const SUBJECT_META = {
  'Língua Portuguesa': ['portugues', 'LÍNGUA PORTUGUESA', 'pink'],
  'Matemática': ['matematica', 'MATEMÁTICA', 'yellow'],
  'Educação Física': ['educacao_fisica', 'EDUCAÇÃO FÍSICA', 'green'],
  'Práticas Esportivas': ['educacao_fisica', 'PRÁTICAS ESPORTIVAS', 'green'],
  'História': ['historia', 'HISTÓRIA', 'orange'],
  'Geografia': ['geografia', 'GEOGRAFIA', 'blue'],
  'Ciências Natureza': ['ciencias', 'CIÊNCIAS NATUREZA', 'green'],
  'Língua Inglesa': ['ingles', 'LÍNGUA INGLESA', 'blue'],
  'Prog. Robótica': ['robotica', 'PROG. ROBÓTICA', 'purple'],
  'Arte': ['artes', 'ARTE', 'purple'],
  'DPC': ['etica', 'DPC', 'purple']
};

function buildDay(sala, dia, manhaList, tardeList) {
  const rows = [];
  manhaList.forEach(([horario, nome], idx) => {
    const [materia, disciplina, cor] = SUBJECT_META[nome];
    rows.push([sala, dia, 'manha', idx + 1, materia, disciplina, horario, cor]);
  });
  tardeList.forEach(([horario, nome], idx) => {
    const [materia, disciplina, cor] = SUBJECT_META[nome];
    rows.push([sala, dia, 'tarde', idx + 1, materia, disciplina, horario, cor]);
  });
  return rows;
}

export const HORARIO_OFICIAL_2026_FUND1 = [
  // =========================================================================
  // SEGUNDA-FEIRA
  // =========================================================================
  ...buildDay(
    '1',
    'segunda',
    [
      ['07:00 ÀS 07:50', 'Língua Portuguesa'],
      ['08:10 ÀS 09:00', 'Língua Portuguesa'],
      ['09:00 ÀS 09:50', 'Matemática'],
      ['09:50 ÀS 10:40', 'Matemática']
    ],
    [
      ['12:20 ÀS 13:10', 'História'],
      ['13:10 ÀS 14:00', 'História'],
      ['14:20 ÀS 15:10', 'Ciências Natureza'],
      ['15:10 ÀS 16:00', 'Ciências Natureza']
    ]
  ),
  ...buildDay(
    '2',
    'segunda',
    [
      ['07:00 ÀS 07:50', 'Língua Portuguesa'],
      ['08:10 ÀS 09:00', 'Língua Portuguesa'],
      ['09:00 ÀS 09:50', 'Matemática'],
      ['09:50 ÀS 10:40', 'Matemática']
    ],
    [
      ['12:20 ÀS 13:10', 'Língua Inglesa'],
      ['13:10 ÀS 14:00', 'Língua Inglesa'],
      ['14:20 ÀS 15:10', 'Ciências Natureza'],
      ['15:10 ÀS 16:00', 'Ciências Natureza']
    ]
  ),

  // =========================================================================
  // TERÇA-FEIRA
  // =========================================================================
  ...buildDay(
    '1',
    'terca',
    [
      ['07:00 ÀS 07:50', 'Práticas Esportivas'],
      ['08:10 ÀS 09:00', 'Práticas Esportivas'],
      ['09:00 ÀS 09:50', 'Língua Portuguesa'],
      ['09:50 ÀS 10:40', 'Língua Portuguesa']
    ],
    [
      ['12:20 ÀS 13:10', 'Ciências Natureza'],
      ['13:10 ÀS 14:00', 'Língua Inglesa'],
      ['14:20 ÀS 15:10', 'Língua Inglesa'],
      ['15:10 ÀS 16:00', 'Ciências Natureza']
    ]
  ),
  ...buildDay(
    '2',
    'terca',
    [
      ['07:00 ÀS 07:50', 'Língua Portuguesa'],
      ['08:10 ÀS 09:00', 'Língua Portuguesa'],
      ['09:00 ÀS 09:50', 'Educação Física'],
      ['09:50 ÀS 10:40', 'Educação Física']
    ],
    [
      ['12:20 ÀS 13:10', 'Língua Inglesa'],
      ['13:10 ÀS 14:00', 'História'],
      ['14:20 ÀS 15:10', 'História'],
      ['15:10 ÀS 16:00', 'Matemática']
    ]
  ),

  // =========================================================================
  // QUARTA-FEIRA (Saída às 11:30 | 12:20-16:00 DPC)
  // =========================================================================
  ...buildDay(
    '1',
    'quarta',
    [
      ['07:00 ÀS 07:50', 'Educação Física'],
      ['08:10 ÀS 09:00', 'Educação Física'],
      ['09:00 ÀS 09:50', 'Língua Portuguesa'],
      ['09:50 ÀS 10:40', 'Língua Portuguesa'],
      ['10:40 ÀS 11:30', 'Matemática']
    ],
    [
      ['12:20 ÀS 16:00', 'DPC']
    ]
  ),
  ...buildDay(
    '2',
    'quarta',
    [
      ['07:00 ÀS 07:50', 'Língua Portuguesa'],
      ['08:10 ÀS 09:00', 'Língua Portuguesa'],
      ['09:00 ÀS 09:50', 'Práticas Esportivas'],
      ['09:50 ÀS 10:40', 'Práticas Esportivas'],
      ['10:40 ÀS 11:30', 'Língua Inglesa']
    ],
    [
      ['12:20 ÀS 16:00', 'DPC']
    ]
  ),

  // =========================================================================
  // QUINTA-FEIRA
  // =========================================================================
  ...buildDay(
    '1',
    'quinta',
    [
      ['07:00 ÀS 07:50', 'Língua Portuguesa'],
      ['08:10 ÀS 09:00', 'Língua Portuguesa'],
      ['09:00 ÀS 09:50', 'Prog. Robótica'],
      ['09:50 ÀS 10:40', 'Prog. Robótica']
    ],
    [
      ['12:20 ÀS 13:10', 'Arte'],
      ['13:10 ÀS 14:00', 'Arte'],
      ['14:20 ÀS 15:10', 'Matemática'],
      ['15:10 ÀS 16:00', 'Matemática']
    ]
  ),
  ...buildDay(
    '2',
    'quinta',
    [
      ['07:00 ÀS 07:50', 'Prog. Robótica'],
      ['08:10 ÀS 09:00', 'Prog. Robótica'],
      ['09:00 ÀS 09:50', 'Língua Portuguesa'],
      ['09:50 ÀS 10:40', 'Língua Portuguesa']
    ],
    [
      ['12:20 ÀS 13:10', 'Matemática'],
      ['13:10 ÀS 14:00', 'Matemática'],
      ['14:20 ÀS 15:10', 'Geografia'],
      ['15:10 ÀS 16:00', 'Geografia']
    ]
  ),

  // =========================================================================
  // SEXTA-FEIRA
  // =========================================================================
  ...buildDay(
    '1',
    'sexta',
    [
      ['07:00 ÀS 07:50', 'Língua Portuguesa'],
      ['08:10 ÀS 09:00', 'Língua Portuguesa'],
      ['09:00 ÀS 09:50', 'Matemática'],
      ['09:50 ÀS 10:40', 'Matemática']
    ],
    [
      ['12:20 ÀS 13:10', 'Língua Inglesa'],
      ['13:10 ÀS 14:00', 'Língua Inglesa'],
      ['14:20 ÀS 15:10', 'Geografia'],
      ['15:10 ÀS 16:00', 'Geografia']
    ]
  ),
  ...buildDay(
    '2',
    'sexta',
    [
      ['07:00 ÀS 07:50', 'Ciências Natureza'],
      ['08:10 ÀS 09:00', 'Ciências Natureza'],
      ['09:00 ÀS 09:50', 'Língua Portuguesa'],
      ['09:50 ÀS 10:40', 'Língua Portuguesa']
    ],
    [
      ['12:20 ÀS 13:10', 'Matemática'],
      ['13:10 ÀS 14:00', 'Matemática'],
      ['14:20 ÀS 15:10', 'Arte'],
      ['15:10 ÀS 16:00', 'Arte']
    ]
  )
];
