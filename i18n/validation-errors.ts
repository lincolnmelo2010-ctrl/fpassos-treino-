// Presentation only: API and Zod schema contracts remain unchanged.
// These forms use English schema messages; render common messages and limits
// in Brazilian Portuguese without mutating the stored values or validators.
const exact: Readonly<Record<string, string>> = {
  'Name required': 'Informe o nome.',
  'Phase required': 'Informe a fase.',
  'Exercise required': 'Selecione um exercício.',
  'Too long': 'O texto é muito longo.',
  'Reps max must be >= reps min': 'O máximo de repetições deve ser igual ou maior que o mínimo.',
  'A distance target needs a duration target': 'Uma meta de distância precisa de uma duração.',
  'An intensity target needs a duration target': 'Uma meta de intensidade precisa de uma duração.',
  'A machine setting needs a duration target': 'Uma configuração do equipamento precisa de uma duração.',
  'A heart rate target needs both bounds': 'Informe os dois limites de frequência cardíaca.',
  'Heart rate max must be >= heart rate min': 'A frequência cardíaca máxima deve ser igual ou maior que a mínima.',
  'Expected integer, received float': 'Informe um número inteiro.',
  'Expected number, received nan': 'Informe um número válido.',
  Required: 'Campo obrigatório.',
  'Invalid input': 'Valor inválido.',
};

export function validationMessage(message: string | undefined, locale: string): string | undefined {
  if (!message || locale !== 'pt') return message;
  if (Object.prototype.hasOwnProperty.call(exact, message)) return exact[message];
  const length = /^String must contain at (least|most) (\d+) character\(s\)$/.exec(message);
  if (length) {
    const count = Number(length[2]);
    return `Use ${length[1] === 'least' ? 'pelo menos' : 'no máximo'} ${count} ${count === 1 ? 'caractere' : 'caracteres'}.`;
  }
  const number = /^Number must be (greater|less) than( or equal to)? (-?\d+(?:\.\d+)?)$/.exec(message);
  if (number) {
    const limit = Number(number[3]).toLocaleString('pt-BR');
    return `Informe um valor ${number[1] === 'greater' ? 'maior' : 'menor'}${number[2] ? ' ou igual' : ''} a ${limit}.`;
  }
  return 'Valor inválido. Confira este campo.';
}
