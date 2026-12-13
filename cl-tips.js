/* Short lines shown while the app loads or changes page: study habits and exam tips for GSEB Commerce students.
   A different line each time, in the screen language (English medium → English, Gujarati medium → Gujarati). */
'use strict';
CL.TIPS = {
  en: [
    'Balance Sheet tallied? Good. Now tally your study hours too.',
    'Debit what comes in, credit what goes out. Same for revision: take in, then write out.',
    'Ten MCQs a day add up to more than three hundred a month.',
    'Read the question twice. Half the marks are lost in the first read.',
    'In Accounts, write the format first. The figures fit in easier after that.',
    'Show your working notes. Examiners give marks for steps, not only the final answer.',
    'Learn the definition word for word, then learn one example with it.',
    'Statistics: write the formula, then put in the values. Never skip the formula line.',
    'Economics answers score better with a diagram. Label both axes.',
    'Organisation of Commerce: points with headings are easier to read than one long paragraph.',
    'A weak chapter today is a strong chapter after three revisions.',
    'Last year’s board paper is the best mock test you can get.',
    'Time yourself. Section A should not eat the time for Section B.',
    'Small breaks help. Study 45 minutes, rest 5.',
    'Mistakes in practice are cheap. Mistakes in the board exam are not.',
    'Underline the key word of each answer: that is what the examiner looks for.',
    'Revise tonight what you learnt this morning. It stays much longer.',
    'Consistency beats cramming. One chapter a day finishes the book.',
    'Check the units: ₹, %, years. Small slips cost full marks.',
    'Journal → Ledger → Trial Balance → Final Accounts. Know the order.',
    'Teach a friend one topic. If you can explain it, you know it.',
    'Write neatly and leave space between answers.',
    'Start with the questions you know best. Confidence saves time.',
    'Your streak is your habit. Keep it alive for one more day.',
    'Good sleep before the exam is part of preparation.',
    'Std 11 basics come back in Std 12. Do not skip them.',
    'Every expert accountant once mixed up debit and credit.',
    'Re-read the textbook line. Board answers come from the textbook.',
    'Practise the chapter you avoid the most. That is where marks are waiting.',
    'Slow and correct is better than fast and wrong.'
  ],
  gu: [
    'પાકું સરવૈયું મળી ગયું? સરસ. હવે અભ્યાસના કલાકોનું પણ સરવૈયું મેળવો.',
    'રોજના 10 MCQ, એક મહિનામાં 300 થી વધુ થાય.',
    'પ્રશ્ન બે વાર વાંચો. ઘણા ગુણ પહેલી વાર ઉતાવળે વાંચવામાં જાય છે.',
    'નામામાં પહેલાં નમૂનો (ફોર્મેટ) લખો, પછી આંકડા સહેલાઈથી ગોઠવાય.',
    'કાર્યનોંધ (વર્કિંગ નોટ્સ) બતાવો. ફક્ત જવાબ નહીં, દરેક પગલાના ગુણ મળે છે.',
    'વ્યાખ્યા શબ્દશઃ યાદ કરો, અને સાથે એક ઉદાહરણ પણ.',
    'આંકડાશાસ્ત્રમાં પહેલાં સૂત્ર લખો, પછી કિંમતો મૂકો. સૂત્રની લીટી ક્યારેય ન છોડો.',
    'અર્થશાસ્ત્રના જવાબમાં આકૃતિ ઉમેરો. બંને અક્ષને નામ આપો.',
    'વાણિજ્ય વ્યવસ્થામાં શીર્ષક સાથેના મુદ્દા લાંબા ફકરા કરતાં વધુ સારા લાગે.',
    'આજનું નબળું પ્રકરણ ત્રણ પુનરાવર્તન પછી મજબૂત બની જાય.',
    'ગયા વર્ષનું બોર્ડનું પેપર એ શ્રેષ્ઠ મોક ટેસ્ટ છે.',
    'સમય માપીને લખો. વિભાગ A માં વિભાગ B નો સમય ન વપરાય.',
    'નાનો વિરામ મદદ કરે. 45 મિનિટ વાંચો, 5 મિનિટ આરામ.',
    'પ્રેક્ટિસની ભૂલ સસ્તી છે, બોર્ડની પરીક્ષાની ભૂલ મોંઘી.',
    'દરેક જવાબનો મુખ્ય શબ્દ નીચે લીટી કરો: પરીક્ષક એ જ શોધે છે.',
    'સવારે શીખેલું રાત્રે ફરી વાંચો. તે લાંબો સમય યાદ રહે.',
    'ગોખણપટ્ટી કરતાં નિયમિતતા જીતે. રોજ એક પ્રકરણ, પુસ્તક પૂરું.',
    'એકમ તપાસો: ₹, %, વર્ષ. નાની ભૂલ પૂરા ગુણ લઈ જાય.',
    'આમનોંધ → ખાતાવહી → કાચું સરવૈયું → વાર્ષિક હિસાબો. ક્રમ યાદ રાખો.',
    'મિત્રને એક મુદ્દો સમજાવો. સમજાવી શકો તો તમને આવડે છે.',
    'સુઘડ લખો અને જવાબો વચ્ચે જગ્યા છોડો.',
    'જે પ્રશ્ન સૌથી સારો આવડે તેનાથી શરૂ કરો. આત્મવિશ્વાસ સમય બચાવે.',
    'તમારી સ્ટ્રીક એ તમારી ટેવ છે. આજે પણ ચાલુ રાખો.',
    'પરીક્ષા પહેલાંની સારી ઊંઘ પણ તૈયારીનો ભાગ છે.',
    'ધોરણ 11 ના પાયા ધોરણ 12 માં ફરી આવે છે. તેને ન છોડો.',
    'દરેક નિષ્ણાત હિસાબનીશે ક્યારેક ઉધાર-જમામાં ભૂલ કરી હતી.',
    'પાઠ્યપુસ્તકની લીટી ફરી વાંચો. બોર્ડના જવાબ પાઠ્યપુસ્તકમાંથી જ આવે છે.',
    'જે પ્રકરણથી સૌથી વધુ દૂર ભાગો છો, ત્યાં જ ગુણ રાહ જુએ છે.',
    'ધીમું અને સાચું, ઝડપી અને ખોટા કરતાં સારું.'
  ]
};
/* Next line: random, never the same as the one shown last (remembered across visits). */
CL.tip = function () {
  const list = CL.TIPS[CL.lang && CL.lang() === 'gu' ? 'gu' : 'en'];
  let last = -1;
  try { last = +localStorage.getItem('cl_tip') ; } catch (e) {}
  let i = Math.floor(Math.random() * list.length);
  if (i === last) i = (i + 1) % list.length;
  try { localStorage.setItem('cl_tip', String(i)); } catch (e) {}
  return list[i];
};
