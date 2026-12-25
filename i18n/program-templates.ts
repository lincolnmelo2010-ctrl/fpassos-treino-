import type { ProgramTemplate } from '@/lib/programs/templates';
import { getTrainingDisplayName } from './training-names';

// Only built-in templates are localized. Exercise identity, IDs, equipment,
// set/rep targets, and all other prescription data remain unmodified.
type TemplateText = { name: string; summary: string; attribution: string; description: string };
const PORTUGUESE: Readonly<Record<string, TemplateText>> = {
  '531-bbb-4day': {
    name: '5/3/1 (Boring But Big, 4 dias)',
    summary: 'Exercícios principais de Wendler 5/3/1 com trabalho complementar BBB de 5 × 10, 4 dias.',
    attribution: 'Jim Wendler 5/3/1. Use 90% de 1RM como carga máxima de treino (TM), alternando semanas de 5, 3 e 1 repetição; última série com o máximo de repetições possível (AMRAP). Complemento: 5 × 10 a cerca de 50–60% da TM.',
    description: 'Wendler 5/3/1 com volume complementar Boring But Big. Defina a carga máxima de treino em 90% de 1RM e progrida a TM, não a carga diária.',
  },
  'gzclp-3day': {
    name: 'GZCLP (progressão linear)',
    summary: 'Progressão linear baseada em GZCL: T1 5 × 3, T2 3 × 10, T3 3 × 15+, 3 dias.',
    attribution: 'GZCLP de Cody Lemon. T1: 5 × 3+ pesado, aumente a carga a cada sessão; passe para 6 × 2 e depois 10 × 1 se estagnar. T2: 3 × 10 (depois 3 × 8, 3 × 6). T3: 3 × 15+, última série AMRAP; aumente a carga quando ela alcançar 25 repetições.',
    description: 'Progressão linear baseada em GZCL com níveis T1 (força principal), T2 (volume secundário) e T3 (acessórios). Aumente a carga a cada sessão até estagnar; então passe ao próximo esquema de repetições.',
  },
  'ppl-6day': {
    name: 'Empurrar / Puxar / Pernas (6 dias)',
    summary: 'Divisão clássica PPL de hipertrofia em 6 dias, 8–12 repetições com 1–2 RIR.',
    attribution: 'Divisão padrão Empurrar/Puxar/Pernas duas vezes por semana. Faixas de hipertrofia (8–15), 1–2 repetições em reserva (RIR); progrida a carga ao atingir o topo da faixa em todas as séries.',
    description: 'Divisão de hipertrofia Empurrar/Puxar/Pernas em 6 dias. Faça cada sessão duas vezes por semana; progrida a carga quando atingir o topo da faixa em todas as séries.',
  },
  'upper-lower-4day': {
    name: 'Superiores / Inferiores (4 dias)',
    summary: 'Divisão superiores/inferiores de 4 dias, equilibrando força e hipertrofia.',
    attribution: 'Divisão padrão de 4 dias. Compostos mais pesados (5–8 repetições) no início da sessão; acessórios de hipertrofia (8–15) depois, com 1–2 RIR.',
    description: 'Divisão superiores/inferiores de 4 dias. Comece com um composto mais pesado e acumule volume de hipertrofia nos acessórios. Progrida a carga no topo de cada faixa.',
  },
  'nsuns-4day': {
    name: 'nSuns 531 LP (4 dias)',
    summary: 'Progressão linear nSuns 531 de 4 dias, com grande volume nos exercícios principais.',
    attribution: 'nSuns 531 LP. O exercício principal segue uma onda de 9 séries (por exemplo, 8/6/4/4/4/5/6/7/8+ repetições, subindo e depois descendo a % da TM). A série-chave AMRAP define o aumento semanal da TM. Registre as repetições prescritas de cada série.',
    description: 'Progressão linear nSuns 531. Cada exercício principal segue uma onda de intensidade de 9 séries, com uma série AMRAP que define o aumento da carga máxima de treino da próxima semana. Siga as repetições prescritas por série.',
  },
  'starting-strength-3day': {
    name: 'Starting Strength (3 × 5, A/B)',
    summary: 'Progressão linear de Rippetoe para iniciantes: dois treinos de corpo inteiro, 3 × 5, aumentando a carga a cada sessão.',
    attribution: 'Starting Strength de Mark Rippetoe. Alterne treinos A e B em 3 sessões semanais. Agachamento 3 × 5 em cada sessão; acrescente 2,5–5 kg quando completar todas as repetições. Terra 1 × 5. Reduza 10% se estagnar.',
    description: 'Progressão linear de Rippetoe com barra para iniciantes. Dois treinos alternados de corpo inteiro, três sessões semanais. Agachamento 3 × 5 em cada sessão; aumente um pouco a carga ao concluir todas as repetições prescritas.',
  },
  'stronglifts-5x5-3day': {
    name: 'StrongLifts 5 × 5 (A/B)',
    summary: 'Dois treinos alternados de corpo inteiro, 5 × 5 nos exercícios principais, com aumento de carga a cada sessão.',
    attribution: 'StrongLifts 5x5 de Mehdi. Alterne A e B em 3 sessões semanais. 5 × 5 no agachamento, supino, desenvolvimento e remada; terra 1 × 5. Acrescente 2,5 kg por sessão; reduza 10% após três tentativas sem sucesso.',
    description: 'Dois treinos alternados de corpo inteiro, três vezes por semana. 5 × 5 nos exercícios principais (terra 1 × 5). Aumente um pouco a carga por sessão e reduza 10% após três estagnações.',
  },
  'madcow-5x5-3day': {
    name: 'Madcow 5 × 5 (intermediário)',
    summary: 'Progressão semanal 5 × 5: série principal pesada na segunda, quarta leve e tríplice recorde na sexta.',
    attribution: 'Madcow 5x5 intermediário. Segunda: 5 séries progressivas até uma série principal de 5. Quarta: volume de recuperação mais leve. Sexta: progressão até uma série pesada e depois uma série de carga reduzida. Progrida semanalmente, não a cada sessão.',
    description: '5 × 5 intermediário com progressão semanal. Aumente a carga entre séries até a série principal pesada de segunda, faça uma quarta mais leve e atinja nova série principal na sexta. Aumente a carga de semana a semana.',
  },
  'phul-4day': {
    name: 'PHUL (Força e Hipertrofia, 4 dias)',
    summary: 'Divisão superiores/inferiores de 4 dias, com dois dias pesados de força e dois de hipertrofia com mais repetições.',
    attribution: 'PHUL — força e hipertrofia para superiores e inferiores. Dois dias de força (3–5 repetições nos principais) e dois de hipertrofia (8–15). Progrida a carga nos dias de força; busque volume e a faixa-alvo nos de hipertrofia.',
    description: 'Força e hipertrofia para superiores e inferiores. Dois dias mais pesados fortalecem os exercícios principais (3–5 repetições) e dois de hipertrofia acumulam volume (8–15). Quatro sessões semanais.',
  },
  'phat-5day': {
    name: 'PHAT (Força e Hipertrofia, 5 dias)',
    summary: 'Divisão de Layne Norton de 5 dias: dois de força e três de hipertrofia com alto volume.',
    attribution: 'PHAT de Layne Norton. Dois dias de força nos exercícios principais (3–5 repetições); três de hipertrofia com os mesmos padrões, cargas mais leves e 8–20 repetições. Cinco sessões semanais, com alto volume geral.',
    description: 'Treinamento adaptativo de força e hipertrofia de Layne Norton. Dois dias de força (3–5 repetições) e três dias de hipertrofia (8–20), com volume para superiores e inferiores. Cinco sessões por semana.',
  },
  'full-body-3day': {
    name: 'Corpo inteiro 3 vezes por semana (iniciante)',
    summary: 'Programa de corpo inteiro para iniciantes, três sessões semanais e volume moderado.',
    attribution: 'Treino de corpo inteiro para iniciantes, três dias não consecutivos por semana. Cada sessão trabalha todo o corpo com um composto principal por padrão de movimento e um acessório. Aumente a carga no topo da faixa em todas as séries.',
    description: 'Programa de corpo inteiro para iniciantes, em três dias não consecutivos. Cada dia inclui agachamento, dobradiça de quadril/puxada, empurrada e acessório, na faixa de 6–15 repetições. Progrida a carga no topo de cada faixa.',
  },
};

const NOTES: Readonly<Record<string, string>> = {
  'Main lift. 5/3/1 wave off training max; last set AMRAP.': 'Exercício principal. Onda 5/3/1 a partir da carga máxima de treino; última série AMRAP.',
  'Boring But Big supplemental: 5x10 at ~50-60% TM.': 'Complementar Boring But Big: 5 × 10 a cerca de 50–60% da TM.',
  'Pulling accessory to balance the pressing volume.': 'Acessório de puxada para equilibrar o volume de empurrar.',
  'T1: 5x3+, last set AMRAP. Add weight each session.': 'T1: 5 × 3+, última série AMRAP. Aumente a carga a cada sessão.',
  'T2: 3x10, then 3x8 then 3x6 on stalls.': 'T2: 3 × 10, depois 3 × 8 e 3 × 6 se estagnar.',
  'T3: 3x15+, last set AMRAP. Add weight when last set hits 25.': 'T3: 3 × 15+, última série AMRAP. Aumente a carga quando a última série chegar a 25.',
  'T3: 3x15+, last set AMRAP.': 'T3: 3 × 15+, última série AMRAP.',
  'nSuns T1 wave: 8/6/4/4/4/5/6/7/8+ reps; key set is AMRAP.': 'Onda nSuns T1: 8/6/4/4/4/5/6/7/8+ repetições; série-chave AMRAP.',
  'nSuns T2 wave: 6/5/3/5/7/4/6/8 reps.': 'Onda nSuns T2: 6/5/3/5/7/4/6/8 repetições.',
  'nSuns T2 wave: 5/5/3/5/7/4/6/8 reps.': 'Onda nSuns T2: 5/5/3/5/7/4/6/8 repetições.',
  'nSuns T1 wave: 5/3/1/3/3/3/5/7/4+ reps; key set is AMRAP.': 'Onda nSuns T1: 5/3/1/3/3/3/5/7/4+ repetições; série-chave AMRAP.',
  '3x5. Add 2.5-5 kg every session you complete all reps.': '3 × 5. Aumente 2,5–5 kg na sessão em que completar todas as repetições.',
  '3x5. Add weight every session you complete all reps.': '3 × 5. Aumente a carga na sessão em que completar todas as repetições.',
  '1x5 working set. Add weight every session.': '1 × 5 série de trabalho. Aumente a carga a cada sessão.',
  '5x3 explosive pulls. Beginners may substitute barbell rows.': '5 × 3 puxadas explosivas. Iniciantes podem substituir por remada com barra.',
  '5x5. Add 2.5 kg every session you complete all reps.': '5 × 5. Aumente 2,5 kg na sessão em que completar todas as repetições.',
  '5x5. Add weight every session you complete all reps.': '5 × 5. Aumente a carga na sessão em que completar todas as repetições.',
  'Ramp 5 sets to a top set of 5. Top set sits near 1-2 RIR.': 'Faça 5 séries progressivas até uma série principal de 5, com cerca de 1–2 RIR.',
  'Ramp 5 sets to a top set of 5.': 'Faça 5 séries progressivas até uma série principal de 5.',
  'Lighter recovery volume; ramp to Mondays 3rd set load.': 'Volume leve de recuperação; progrida até a carga da terceira série de segunda-feira.',
  'Lighter recovery volume.': 'Volume mais leve de recuperação.',
  'Lighter ramp; save the heavy pull for the weekly progression.': 'Progressão mais leve; reserve a puxada pesada para a progressão semanal.',
  'Ramp to a heavy top set of 3 (PR set), then one back-off set of 8.': 'Progrida até uma série pesada de 3 (recorde pessoal), seguida de uma série de 8 com carga reduzida.',
  'Ramp to a heavy top set of 3 (PR set), then a back-off set.': 'Progrida até uma série pesada de 3 (recorde pessoal), seguida de uma série com carga reduzida.',
  'Ramp to a heavy top set, then a back-off set.': 'Progrida até uma série principal pesada, seguida de uma série com carga reduzida.',
};

export function localizeTemplateNote(note: string, locale: string): string {
  return locale === 'pt' ? NOTES[note] ?? note : note;
}

export function localizeProgramTemplate(template: ProgramTemplate, locale: string): ProgramTemplate {
  const l = locale === 'pt' ? PORTUGUESE[template.slug] : undefined;
  if (!l) return template;
  return {
    ...template,
    name: l.name,
    summary: l.summary,
    attribution: l.attribution,
    program: {
      ...template.program,
      name: getTrainingDisplayName(template.program.name, locale),
      phase: getTrainingDisplayName(template.program.phase ?? '', locale),
      description: l.description,
      workouts: template.program.workouts.map((workout) => ({
        ...workout,
        name: getTrainingDisplayName(workout.name, locale),
        exercises: workout.exercises.map((exercise) => ({
          ...exercise,
          ...(exercise.notes ? { notes: localizeTemplateNote(exercise.notes, locale) } : {}),
        })),
      })),
    },
  };
}
