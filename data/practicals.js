/* CommerceLab practicals (Accountancy journal entries, Statistics calculations). From v35, unchanged. */
window.CL_PRACTICALS = {
 "ac": [
  {
   "stmt": "Purchased goods worth ₹5,000 on credit from Raj Traders.",
   "dr": "Purchases A/c",
   "cr": "Raj Traders A/c",
   "amt": 5000,
   "note": "Purchases (Nominal: Debit all expenses) Dr | Raj Traders (Personal: Credit the Giver) Cr",
   "hint": "This is a credit purchase. Apply: Real/Nominal for Purchases, Personal for supplier."
  },
  {
   "stmt": "Sold goods worth ₹8,000 for cash.",
   "dr": "Cash A/c",
   "cr": "Sales A/c",
   "amt": 8000,
   "note": "Cash (Real: Debit what comes in) Dr | Sales (Nominal: Credit all incomes) Cr",
   "hint": "Cash sale. Cash is Real account. Sales is Nominal income."
  },
  {
   "stmt": "Paid rent ₹2,000 by cheque.",
   "dr": "Rent A/c",
   "cr": "Bank A/c",
   "amt": 2000,
   "note": "Rent (Nominal: Debit all expenses) Dr | Bank (Real: Credit what goes out) Cr",
   "hint": "Rent = expense (Nominal A/c). Payment by cheque = Bank goes out (Real A/c)."
  },
  {
   "stmt": "Received ₹3,500 from Mehul Seth in full settlement of ₹4,000 due.",
   "dr": "Cash A/c",
   "cr": "Mehul Seth A/c",
   "note": "Cash Dr ₹3,500 | Discount Allowed Dr ₹500 | Mehul Seth A/c Cr ₹4,000",
   "amt": 3500,
   "hint": "Two entries: Cash received + Discount allowed. Mehul is personal account."
  },
  {
   "stmt": "Purchased office furniture worth ₹12,000 for cash.",
   "dr": "Furniture A/c",
   "cr": "Cash A/c",
   "amt": 12000,
   "note": "Furniture (Real: Debit what comes in) Dr | Cash (Real: Credit what goes out) Cr",
   "hint": "Furniture is a tangible asset = Real Account. Cash goes out = Real Account."
  }
 ],
 "st": [
  {
   "stmt": "Calculate Mean, Median and Mode for: 5, 8, 12, 8, 15, 20, 8, 10, 12",
   "data": [
    5,
    8,
    12,
    8,
    15,
    20,
    8,
    10,
    12
   ],
   "type": "central"
  },
  {
   "stmt": "Find Arithmetic Mean using Direct Method:\nX: 10, 20, 30, 40, 50\nf:  5,  8, 12,  7,  3",
   "data": {
    "x": [
     10,
     20,
     30,
     40,
     50
    ],
    "f": [
     5,
     8,
     12,
     7,
     3
    ]
   },
   "type": "mean_grouped"
  },
  {
   "stmt": "Find Arithmetic Mean using Step-Deviation Method.\nA=30, h=10:\nX: 10, 20, 30, 40, 50 | f: 4, 7, 10, 8, 6",
   "data": {
    "x": [
     10,
     20,
     30,
     40,
     50
    ],
    "f": [
     4,
     7,
     10,
     8,
     6
    ],
    "A": 30,
    "h": 10
   },
   "type": "mean_step"
  },
  {
   "stmt": "Calculate Median for individual data:\n7, 3, 15, 9, 21, 5, 12, 18, 6",
   "data": [
    7,
    3,
    15,
    9,
    21,
    5,
    12,
    18,
    6
   ],
   "type": "median"
  },
  {
   "stmt": "Find Mode for the following data:\n3, 5, 7, 5, 9, 5, 3, 7, 5, 3, 5",
   "data": [
    3,
    5,
    7,
    5,
    9,
    5,
    3,
    7,
    5,
    3,
    5
   ],
   "type": "mode"
  }
 ]
};
