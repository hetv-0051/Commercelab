/* CommerceLab settings shared by every page. The Firebase web config is public by design (it only identifies the
   project); access is controlled by Firebase Auth and database.rules.json. */
'use strict';
window.CL = window.CL || {};
CL.firebase = {
  apiKey: 'AIzaSyCclY4r0R1a99GhKsM_oOg672oSup_8xBw',
  authDomain: 'commercelab-2269.firebaseapp.com',
  databaseURL: 'https://commercelab-2269-default-rtdb.firebaseio.com',
  projectId: 'commercelab-2269',
  storageBucket: 'commercelab-2269.firebasestorage.app',
  messagingSenderId: '34010836169',
  appId: '1:34010836169:web:410ad9650fd9e80d973118'
};
CL.actions = CL.actions || {};   // button handlers, by data-act name
CL.api = '/v1';
CL.version = '1.0.0-dev';
/* Subjects (SPCC removed). bs = OCM, shown as "OCM (BS)". */
CL.SUBJECTS = [
  { id: 'ac', icon: '📒', en: 'Accountancy', gu: 'નામાનાં મૂળતત્ત્વો' },
  { id: 'bs', icon: '💼', en: 'OCM (BS)', gu: 'વાણિજ્ય વ્યવસ્થા અને સંચાલન (BS)' },
  { id: 'ec', icon: '📈', en: 'Economics', gu: 'અર્થશાસ્ત્ર' },
  { id: 'st', icon: '📊', en: 'Statistics', gu: 'આંકડાશાસ્ત્ર' }
];
CL.DIFF = ['easy', 'medium', 'hard', 'extreme'];
CL.XP = { easy: 5, medium: 10, hard: 15, extreme: 20 };   // XP for a correct answer
CL.DAILY_GOAL = 20;                                        // questions a day
CL.TODAY_SET = 10;                                         // "Today's 10"
