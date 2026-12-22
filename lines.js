'use strict';
/* Falas do jogo (texto da legenda e quem fala). O áudio e a boca vêm de audio/manifest.json. Gerado por tools/build_audio.py */
const LINES = {
 "t_title": {
  "sp": "A",
  "cap": "Mestre Soldador! A Grande Luta!"
 },
 "w_1": {
  "sp": "M",
  "cap": "Bem-vindo à oficina, Zeca! Hoje você vai aprender a soldar, e depois entrar na Grande Luta!"
 },
 "w_2": {
  "sp": "Z",
  "cap": "Estou pronto, Mestre!"
 },
 "w_3": {
  "sp": "M",
  "cap": "Primeiro, segurança! Máscara, luvas e avental. Sempre!"
 },
 "w_4": {
  "sp": "M",
  "cap": "Agora, vá até a bancada. Eu espero por você lá."
 },
 "w_5": {
  "sp": "M",
  "cap": "Aqui na bancada, você vai soldar duas chapas de aço, com eletrodo revestido."
 },
 "w_6": {
  "sp": "M",
  "cap": "Siga a linha da junta, subindo e descendo. E cuide da velocidade: nem devagar demais, nem depressa demais."
 },
 "w_7": {
  "sp": "M",
  "cap": "Mantenha o ponteiro na faixa verde. Pronto? Arco aberto!"
 },
 "tip_off": {
  "sp": "M",
  "cap": "Volte para a linha!"
 },
 "tip_slow": {
  "sp": "M",
  "cap": "Devagar demais! Vai furar a chapa!"
 },
 "tip_fast": {
  "sp": "M",
  "cap": "Depressa demais! O cordão fica fino!"
 },
 "tip_good": {
  "sp": "M",
  "cap": "Isso! Cordão bonito!"
 },
 "r_insp": {
  "sp": "IN",
  "cap": "Vou inspecionar a sua solda."
 },
 "g_S": {
  "sp": "M",
  "cap": "Nota máxima! Cordão perfeito, sem um furinho!"
 },
 "g_A": {
  "sp": "M",
  "cap": "Muito boa! Quase sem defeito."
 },
 "g_B": {
  "sp": "M",
  "cap": "Boa solda! Dá para melhorar o acabamento."
 },
 "g_C": {
  "sp": "M",
  "cap": "Passou, mas tem furinhos e respingo. Treine mais."
 },
 "g_D": {
  "sp": "M",
  "cap": "Essa precisa refazer. Mas todo soldador começa assim!"
 },
 "w_8": {
  "sp": "M",
  "cap": "Quanto melhor a solda, mais forte é o seu lutador. Agora, vá até o portão da arena!"
 },
 "in_tip": {
  "sp": "IN",
  "cap": "Respingo e furinho derrubam a nota. Segure a velocidade firme."
 },
 "ch_tip": {
  "sp": "CH",
  "cap": "Quero essa obra pronta para ontem!"
 },
 "gate_no": {
  "sp": "M",
  "cap": "Primeiro faça a solda na bancada!"
 },
 "ro_intro": {
  "sp": "A",
  "cap": "Escolha o seu lutador!"
 },
 "f_q": {
  "sp": "A",
  "cap": "Quartas de final!"
 },
 "f_s": {
  "sp": "A",
  "cap": "Semifinal!"
 },
 "f_f": {
  "sp": "A",
  "cap": "A grande final!"
 },
 "f_r1": {
  "sp": "A",
  "cap": "Primeira rodada!"
 },
 "f_r2": {
  "sp": "A",
  "cap": "Segunda rodada!"
 },
 "f_r3": {
  "sp": "A",
  "cap": "Rodada decisiva!"
 },
 "f_go": {
  "sp": "A",
  "cap": "Podem lutar!"
 },
 "f_ko": {
  "sp": "A",
  "cap": "Nocaute!"
 },
 "f_time": {
  "sp": "A",
  "cap": "Fim do tempo!"
 },
 "f_draw": {
  "sp": "A",
  "cap": "Empate!"
 },
 "f_win_EL": {
  "sp": "A",
  "cap": "Vitória do Eletrodo!"
 },
 "f_win_MI": {
  "sp": "A",
  "cap": "Vitória do MIG!"
 },
 "f_win_MA": {
  "sp": "A",
  "cap": "Vitória do MAG!"
 },
 "f_win_TI": {
  "sp": "A",
  "cap": "Vitória da TIG!"
 },
 "f_win_TU": {
  "sp": "A",
  "cap": "Vitória do Arame Tubular!"
 },
 "f_win_SU": {
  "sp": "A",
  "cap": "Vitória do Arco Submerso!"
 },
 "f_win_VO": {
  "sp": "A",
  "cap": "Vitória do Oxigás!"
 },
 "f_win_PO": {
  "sp": "A",
  "cap": "Vitória da Solda a Ponto!"
 },
 "e_champ": {
  "sp": "A",
  "cap": "Temos um campeão! Parabéns!"
 },
 "e_m": {
  "sp": "M",
  "cap": "Parabéns, Zeca! Você aprendeu a soldar e venceu a Grande Luta!"
 },
 "e_z": {
  "sp": "Z",
  "cap": "Eu consegui, Mestre!"
 },
 "l_m": {
  "sp": "M",
  "cap": "Não desanime! Treine a solda na oficina e volte mais forte!"
 },
 "ro_EL": {
  "sp": "EL",
  "cap": "Eletrodo revestido! Resisto ao vento, mas deixo escória."
 },
 "ro_MI": {
  "sp": "MI",
  "cap": "MIG! Arame contínuo, gás inerte e muita velocidade."
 },
 "ro_MA": {
  "sp": "MA",
  "cap": "MAG! Gás ativo, mais barato, ótimo para aço."
 },
 "ro_TI": {
  "sp": "TI",
  "cap": "TIG! Tungstênio, argônio e acabamento perfeito."
 },
 "ro_TU": {
  "sp": "TU",
  "cap": "Arame tubular! Tenho fluxo por dentro, e deposito bastante."
 },
 "ro_SU": {
  "sp": "SU",
  "cap": "Arco submerso. Trabalho escondido, pesado, e muito rápido."
 },
 "ro_VO": {
  "sp": "VO",
  "cap": "Oxigás! Chama de acetileno e oxigênio. Não precisa de tomada."
 },
 "ro_PO": {
  "sp": "PO",
  "cap": "Solda a ponto! Eu prendo chapas de carro em menos de um segundo."
 }
};
