import { fmtDate, inr, numberToIndianWords } from './fields.js';

export const VCA_DEFAULT_OFFICE_GURUGRAM =
  'C/o 91 Springboard, Level 2, Augusta Point, Golf Course Road, Sector 53, Gurugram, Haryana – 122002';
export const VCA_DEFAULT_OFFICE_BANGALORE =
  '994/79, 27th A main road, Jayanagar 9th block, Bangalore – 560041';
export const VCA_FOOTER_CONTACT_LINE =
  'Handheld: 90356 73295 | | legal_team@vcassociates.legal | vipin@vcassociates.legal';

export const SOP_STAGES = [
  {
    id: 'ALL',
    shortLabel: 'All 13 Templates',
    title: 'All 13 Resolve 360 Official Templates',
    stepBadge: 'SOP STEPS 8–12',
    description: 'Complete library of 13 official client & legal letterhead templates governed by the Resolve 360 Post-Sales SOP.',
  },
  {
    id: 'STEP_8',
    shortLabel: 'Step 8 · Client Drafts (2)',
    title: 'Stage I (SOP Step 8): Intimation Notices Sent by Client',
    stepBadge: 'SOP STEP 8',
    description: 'Plain-format drafts sent directly by the client from their registered email ID for each bank account.',
  },
  {
    id: 'STEP_9',
    shortLabel: 'Step 9 · VC & Associates Follow-Up (2)',
    title: 'Stage II (SOP Step 9): Follow-Up Intimation on Legal Letterhead (+1 Week)',
    stepBadge: 'SOP STEP 9',
    description: 'Sent one week after Step 8 on official VC & Associates letterhead with Letter of Authorization.',
  },
  {
    id: 'STEP_11_12',
    shortLabel: 'Steps 11–12 · Notices, Arbitration & Settlement (9)',
    title: 'Stage III (SOP Steps 11–12): Harassment C&D, Legal Notice Replies, Arbitration/ODR & Settlement',
    stepBadge: 'SOP STEPS 11–12',
    description: 'Ongoing handling of recovery harassment, family declarations, demand/recall notices, Section 21 arbitration, ODR complaints, and OTS proposals.',
  },
];

const todayDDMMYYYY = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()}`;
};

const extractCity = (addr = '', branch = '') => {
  const combined = `${branch} ${addr}`;
  const cities = ['Gurugram', 'Pune', 'Bengaluru', 'Bangalore', 'Chennai', 'Kolkata', 'Mumbai', 'New Delhi', 'Delhi', 'Ludhiana', 'Ahmedabad', 'Vadodara'];
  const hit = cities.find((c) => combined.toLowerCase().includes(c.toLowerCase()));
  return hit || 'Gurugram';
};

/**
 * Complete catalog of the 13 official Resolve 360 document templates.
 * Note: The Resolve 360 SOP document itself is strictly operational background logic and is NOT listed here.
 */
export const RESOLVE_360_TEMPLATES = [
  /* ============================================================================
   * 1. Intimation Draft through Client.docx (SOP Step 8)
   * ============================================================================ */
  {
    id: 'step8-client-intimation',
    number: 1,
    filename: 'Intimation Draft through Client.docx',
    shortLabel: '01 · Client Hardship Intimation',
    title: 'Intimation of Financial Hardship & Request for Temporary Relief (Through Client)',
    sopStage: 'STEP_8',
    sopStageLabel: 'SOP Step 8 · Sent from Client Registered Email ID',
    docCode: 'R360/SOP-08/CLIENT-INTIMATION',
    hasLetterhead: false,
    footerType: 'NONE',
    fields: [
      { key: 'date', label: 'Date', type: 'text', placeholder: 'DD-MM-YYYY' },
      { key: 'bankName', label: 'Name of Bank / NBFC / Financial Institution', type: 'text', wide: true },
      { key: 'clientName', label: 'Borrower Full Name', type: 'text' },
      { key: 'loanAccountNo', label: 'Loan Account No.', type: 'text' },
      { key: 'loanType', label: 'Loan Type', type: 'text' },
      { key: 'defermentReason', label: 'Specific Reason(s) for Financial Hardship (SOP Step 6)', type: 'textarea', wide: true },
      { key: 'defermentDetails', label: 'Brief Details of Client-Specific Circumstances', type: 'textarea', wide: true },
    ],
    getDefaultValues: (c) => ({
      date: todayDDMMYYYY(),
      bankName: c?.lender?.bank ? `${c.lender.bank}${c.lender.branch ? `, ${c.lender.branch}` : ''}` : '[NAME OF BANK / NBFC / FINANCIAL INSTITUTION]',
      clientName: c?.client?.name || '[CLIENT FULL NAME]',
      loanAccountNo: c?.loan?.accountNo || '[__________]',
      loanType: c?.loan?.type || '[Loan Type]',
      defermentReason: c?.sop?.defermentReason || 'sudden financial hardship and multiple existing financial commitments',
      defermentDetails:
        c?.sop?.defermentDetails ||
        'Due to unforeseen medical and employment/business disruptions, my regular monthly cash inflow has been severely impacted.',
    }),
    buildPages: (v) => [
      {
        pageTitle: 'Client Hardship Intimation Draft',
        blocks: [
          { type: 'metaLine', text: `Date: ${v.date}` },
          {
            type: 'subject',
            text: `Subject: Intimation of Financial Hardship and Request for Temporary Relief in respect of Loan Account No. ${v.loanAccountNo}`,
          },
          {
            type: 'addressee',
            lines: [
              'To,',
              'The Branch Manager / Authorized Officer / Nodal Officer',
              v.bankName,
            ],
          },
          {
            type: 'referenceBlock',
            items: [
              { label: 'Borrower', value: v.clientName },
              { label: 'Loan Account No.', value: v.loanAccountNo },
              { label: 'Loan Type', value: v.loanType },
            ],
          },
          { type: 'salutation', text: 'Respected Sir/Madam,' },
          {
            type: 'paragraph',
            text: `I, ${v.clientName}, the borrower under the above-mentioned loan account, am writing this communication to bring to your kind notice my present financial circumstances, which have temporarily affected my ability to maintain timely repayment of the aforesaid loan.`,
          },
          {
            type: 'paragraph',
            text: `I am presently facing financial hardship on account of ${v.defermentReason}.`,
          },
          {
            type: 'paragraph',
            text: v.defermentDetails,
          },
          {
            type: 'paragraph',
            text: 'Due to the aforesaid circumstances, my available financial resources have been substantially affected, making it difficult for me to maintain the EMI payments in accordance with the existing repayment schedule. I have nevertheless been making reasonable efforts to manage my financial obligations and improve my financial position.',
          },
          {
            type: 'paragraph',
            text: 'I respectfully submit that the present repayment difficulty is temporary and not intentional, and I have no intention to permanently avoid or disregard my repayment obligations. I remain willing to engage with the lender in good faith for an appropriate and lawful resolution of the outstanding liability.',
          },
          {
            type: 'paragraph',
            text: "In view of the circumstances stated above, I respectfully request your good office to kindly consider granting temporary deferment or rescheduling of the EMI payments for a reasonable period, subject to the applicable policy and approval of the lender. I further request that my case may kindly be considered for suitable hardship relief, restructuring, rescheduling, moratorium, or any other appropriate repayment arrangement that may be available under the lender's applicable policies.",
          },
          {
            type: 'paragraph',
            text: 'I also request that my present financial circumstances and the temporary nature of the financial difficulty may kindly be taken into consideration while undertaking any recovery-related communication or action. I further request you to provide the details of the concerned Authorized Officer / Nodal Officer / Grievance Officer, as applicable, so that further communication and discussions regarding an appropriate resolution of the loan account may be undertaken in an orderly manner.',
          },
          {
            type: 'paragraph',
            text: 'I assure you that I remain committed to resolving the outstanding liability and shall make reasonable efforts to regularise the account as my financial circumstances improve.',
          },
          {
            type: 'paragraph',
            text: 'This communication is being made in good faith and with the intention of facilitating an orderly and practical resolution of the matter.',
          },
          {
            type: 'paragraph',
            text: 'Kindly consider the above circumstances and communicate your response at the earliest.',
          },
          { type: 'paragraph', text: 'Thank you.' },
          {
            type: 'signOff',
            lines: ['Regards,', v.clientName, 'Borrower'],
          },
        ],
      },
    ],
  },

  /* ============================================================================
   * 2. Intimation of Preferred Location Draft through Client.docx (SOP Step 8)
   * ============================================================================ */
  {
    id: 'step8-client-preferred-location',
    number: 2,
    filename: 'Intimation of Preferred Location Draft through Client.docx',
    shortLabel: '02 · Client Preferred Location',
    title: 'Intimation of Preferred Location & Mode of Communication (Through Client)',
    sopStage: 'STEP_8',
    sopStageLabel: 'SOP Step 8 · Sent from Client Registered Email ID',
    docCode: 'R360/SOP-08/CLIENT-LOCATION',
    hasLetterhead: false,
    footerType: 'NONE',
    fields: [
      { key: 'date', label: 'Date', type: 'text', placeholder: 'DD-MM-YYYY' },
      { key: 'bankName', label: 'Name of Bank / NBFC / Financial Institution', type: 'text', wide: true },
      { key: 'clientName', label: 'Borrower Full Name', type: 'text' },
      { key: 'loanAccountNo', label: 'Loan Account No.', type: 'text' },
      { key: 'loanType', label: 'Loan Type', type: 'text' },
      { key: 'preferredLocation', label: 'Preferred Meeting Location (SOP Step 8)', type: 'textarea', wide: true },
      { key: 'preferredMobile', label: 'Preferred Mobile', type: 'text' },
      { key: 'preferredEmail', label: 'Preferred Email', type: 'text' },
    ],
    getDefaultValues: (c) => ({
      date: todayDDMMYYYY(),
      bankName: c?.lender?.bank ? `${c.lender.bank}${c.lender.branch ? `, ${c.lender.branch}` : ''}` : '[NAME OF BANK / NBFC / FINANCIAL INSTITUTION]',
      clientName: c?.client?.name || '[CLIENT FULL NAME]',
      loanAccountNo: c?.loan?.accountNo || '[__________]',
      loanType: c?.loan?.type || '[Loan Type]',
      preferredLocation: c?.sop?.preferredLocation || c?.client?.address || VCA_DEFAULT_OFFICE_GURUGRAM,
      preferredMobile: c?.client?.phone || c?.sop?.callForwardingNo || '+91 90356 73295',
      preferredEmail: c?.client?.email || 'legal_team@vcassociates.legal',
    }),
    buildPages: (v) => [
      {
        pageTitle: 'Client Preferred Location Intimation Draft',
        blocks: [
          { type: 'metaLine', text: `Date: ${v.date}` },
          {
            type: 'subject',
            text: `Subject: Intimation of Preferred Location and Mode of Communication in respect of Loan Account No. ${v.loanAccountNo}`,
          },
          {
            type: 'addressee',
            lines: ['To,', 'The Branch Manager', v.bankName],
          },
          {
            type: 'referenceBlock',
            items: [
              { label: 'Borrower', value: v.clientName },
              { label: 'Loan Account No.', value: v.loanAccountNo },
              { label: 'Loan Type', value: v.loanType },
            ],
          },
          { type: 'salutation', text: 'Respected Sir/Madam,' },
          {
            type: 'paragraph',
            text: `I, ${v.clientName}, the borrower under the above-mentioned loan account, issue this communication for the purpose of facilitating orderly and appropriate communication with the lender in relation to the aforesaid loan account.`,
          },
          {
            type: 'paragraph',
            text: 'For any physical meeting, discussion, or interaction concerning the aforesaid loan account, my preferred meeting location is:',
          },
          {
            type: 'highlightBox',
            title: 'Preferred Meeting Location:',
            lines: [v.preferredLocation],
          },
          {
            type: 'paragraph',
            text: 'I request that, wherever a physical meeting is considered necessary, it may preferably be conducted at the above-mentioned location or at any other location mutually agreed upon in advance.',
          },
          {
            type: 'paragraph',
            text: 'Regarding communication, I would like to state my preferred mode: routine communications concerning the aforementioned loan account, including discussions about repayment, outstanding dues, resolution proposals, and other account-related matters, may preferably be made through the following channels:',
          },
          {
            type: 'referenceBlock',
            items: [
              { label: 'Preferred Mobile', value: v.preferredMobile },
              { label: 'Preferred Email', value: v.preferredEmail },
            ],
          },
          {
            type: 'paragraph',
            text: 'In cases where a physical meeting or visit is deemed necessary, I request reasonable prior intimation specifying the proposed date, time, location, and purpose of such meeting or visit.',
          },
          {
            type: 'paragraph',
            text: 'I also wish to request that the lender and its authorized representatives ensure that all recovery-related communications and interactions are conducted through lawful and appropriate channels. It would be appreciated if unnecessary, repeated, or unannounced visits to my residence, workplace, or other locations not designated for such interaction could be avoided, especially when matters can reasonably be addressed through appropriate communication channels. Furthermore, any lawful physical visit should be conducted by duly authorized personnel and in accordance with applicable regulatory directions and law. This request is intended solely to facilitate orderly communication and should not be construed as an attempt to prevent, obstruct, or interfere with any lawful recovery action or legal proceeding.',
          },
          {
            type: 'paragraph',
            text: 'I remain willing to communicate with the lender and participate in bona-fide discussions concerning the aforementioned loan account and the resolution of any outstanding liabilities. Accordingly, I kindly request the details of the concerned Authorized Officer for further communication.',
          },
          {
            type: 'paragraph',
            text: 'Lastly, I wish to reserve all rights and clarify that nothing contained in this communication shall be construed as an unconditional admission of the amount claimed, a waiver of any legal, contractual, or statutory rights available to me, a promise to make payment by any particular date unless separately agreed upon in writing, or an objection to any lawful proceedings or recovery measures initiated in accordance with applicable law. All rights and remedies available to me are expressly reserved.',
          },
          {
            type: 'paragraph',
            text: 'You are requested to update your records accordingly and acknowledge receipt of this communication.',
          },
          { type: 'paragraph', text: 'Thank you.' },
          {
            type: 'signOff',
            lines: ['Regards,', v.clientName, 'Borrower'],
          },
        ],
      },
    ],
  },

  /* ============================================================================
   * 3. intimation for representation .docx (SOP Step 9)
   * ============================================================================ */
  {
    id: 'step9-intimation-representation',
    number: 3,
    filename: 'intimation for representation .docx',
    shortLabel: '03 · Representation & LOA (VCA)',
    title: 'Intimation of Representation & Letter of Authorization (VC & Associates)',
    sopStage: 'STEP_9',
    sopStageLabel: 'SOP Step 9 · Follow-Up on VC & Associates Letterhead (+1 Week)',
    docCode: 'VCA/SOP-09/REP-AUTH',
    hasLetterhead: true,
    footerType: 'TWO_CITIES',
    fields: [
      { key: 'date', label: 'Date', type: 'text' },
      { key: 'recipientDept', label: 'Recipient Department', type: 'text' },
      { key: 'bankName', label: 'Name of Bank / NBFC / Financial Institution', type: 'text' },
      { key: 'bankAddress', label: 'Bank / Branch Address', type: 'text' },
      { key: 'bankEmail', label: 'Bank Official Email ID', type: 'text' },
      { key: 'clientName', label: 'Borrower / Client Full Name', type: 'text' },
      { key: 'parentOrSpouseName', label: 'S/o, D/o, W/o Name (For Letter of Authorization)', type: 'text' },
      { key: 'loanAccountNo', label: 'Loan / Account No.', type: 'text' },
      { key: 'noticeDate', label: 'Notice Dated (if applicable)', type: 'text' },
      { key: 'defermentReason', label: 'Reason for Financial Difficulties (Clause 2)', type: 'textarea', wide: true },
      { key: 'clientAddress', label: 'Client Complete Address', type: 'text', wide: true },
      { key: 'clientMobile', label: 'Client Mobile No.', type: 'text' },
      { key: 'clientEmail', label: 'Client Email Address', type: 'text' },
      { key: 'city', label: 'Place / City', type: 'text' },
      { key: 'lawFirmName', label: 'Name of Law Firm / Office', type: 'text' },
      { key: 'lawFirmAddress', label: 'Law Firm Office Address', type: 'text', wide: true },
      { key: 'advocateName', label: 'Advocate / Authorized Representative Name', type: 'text' },
      { key: 'advocateDesignation', label: 'Designation', type: 'text' },
      { key: 'advocateEnrollmentNo', label: 'Enrollment No.', type: 'text' },
      { key: 'advocateEmail', label: 'Advocate Email ID', type: 'text' },
      { key: 'advocateMobile', label: 'Advocate Contact No.', type: 'text' },
    ],
    getDefaultValues: (c, adv) => ({
      date: todayDDMMYYYY(),
      recipientDept: 'Authorized Officer / Legal Department / Recovery Department',
      bankName: c?.lender?.bank || '[Name of Bank/NBFC/Financial Institution]',
      bankAddress: c?.lender?.branch || 'Head Office / Concerned Branch',
      bankEmail: 'nodalofficer@bank.in',
      clientName: c?.client?.name || '[CLIENT NAME]',
      parentOrSpouseName: c?.sop?.parentOrSpouseName || 'Shri Motilal',
      loanAccountNo: c?.loan?.accountNo || '[XXXXXXXX]',
      noticeDate: c?.loan?.npaDate ? fmtDate(c.loan.npaDate) : 'N/A',
      defermentReason:
        c?.sop?.defermentReason ||
        'loss of employment / medical treatment of family members / multiple EMI obligations and temporary cash-flow constraints',
      clientAddress: c?.client?.address || '[COMPLETE ADDRESS]',
      clientMobile: c?.client?.phone || '+91 98XXX XXXXX',
      clientEmail: c?.client?.email || 'client@domain.in',
      city: extractCity(c?.client?.address, c?.lender?.branch),
      lawFirmName: 'VC & ASSOCIATES, Advocates & Legal Consultants',
      lawFirmAddress: VCA_DEFAULT_OFFICE_GURUGRAM,
      advocateName: adv?.name || 'Adv. Vipin Choudhary',
      advocateDesignation: 'Senior Advocate / Authorized Representative',
      advocateEnrollmentNo: adv?.barId || 'MAH/1893/2014',
      advocateEmail: 'legal_team@vcassociates.legal | vipin@vcassociates.legal',
      advocateMobile: '+91 90356 73295',
    }),
    buildPages: (v) => [
      {
        pageTitle: 'Page 1 · Intimation of Representation',
        blocks: [
          { type: 'metaLine', text: `Date: ${v.date}\nBY EMAIL / REGISTERED POST / SPEED POST` },
          {
            type: 'addressee',
            lines: [
              'To,',
              `The ${v.recipientDept}`,
              v.bankName,
              v.bankAddress,
              v.bankEmail,
            ],
          },
          {
            type: 'subject',
            text: `Subject: Intimation of Representation and Authorization to Act on Behalf of Mr./Ms. ${v.clientName} in respect of Loan/Account No. ${v.loanAccountNo}`,
          },
          {
            type: 'referenceBlock',
            title: 'Reference:',
            items: [
              { label: 'Loan/Account No.', value: v.loanAccountNo },
              { label: 'Notice dated (if applicable)', value: v.noticeDate },
              { label: 'Name of Borrower', value: `Mr./Ms. ${v.clientName}` },
            ],
          },
          { type: 'salutation', text: 'Dear Sir/Madam,' },
          {
            type: 'paragraph',
            text: `We, ${v.lawFirmName}, having our office at ${v.lawFirmAddress}, write this communication under the instructions of and on behalf of our client, Mr./Ms. ${v.clientName}, in connection with the financial account/loan facility bearing Account/Loan No. ${v.loanAccountNo} maintained with your institution.`,
          },
          { type: 'sectionHeading', text: '1. Intimation of Representation' },
          {
            type: 'paragraph',
            text: `We hereby formally intimate you that Mr./Ms. ${v.clientName} has appointed and authorized us to represent him/her in connection with the aforesaid financial account and all related communications, correspondence, notices, repayment discussions, settlement discussions, and other matters arising in connection therewith.`,
          },
          {
            type: 'paragraph',
            text: 'Accordingly, with effect from the date of this communication, all communications, correspondence, notices, demands, statements, and other communications relating to the aforesaid account may also be addressed to and/or marked to the undersigned representatives.',
          },
          {
            type: 'paragraph',
            text: 'Our client has specifically instructed us to liaise with your institution for the purpose of communicating his/her position, addressing outstanding issues, discussing repayment/regularisation/settlement options, and facilitating an amicable resolution of the matter.',
          },
          { type: 'sectionHeading', text: '2. Circumstances of the Client' },
          {
            type: 'paragraph',
            text: `Our client is presently facing financial difficulties due to ${v.defermentReason}.`,
          },
          {
            type: 'paragraph',
            text: 'As a consequence of the aforesaid circumstances, our client is presently experiencing financial hardship and has been unable to maintain regular payments towards the outstanding dues.',
          },
          {
            type: 'paragraph',
            text: 'It is submitted that the temporary inability of our client to make regular payments is not attributable to any wilful or deliberate intention to evade his/her financial obligations. Our client remains willing to resolve the outstanding dues in an amicable and mutually acceptable manner, subject to his/her present financial circumstances.',
          },
          { type: 'sectionHeading', text: '3. Request for Communication through Authorized Representatives' },
          {
            type: 'paragraph',
            text: 'In view of the above, you are requested to kindly take this representation on record and update your records accordingly. You are further requested to direct all future communications concerning the aforesaid account, including any demand, recall, recovery, settlement, repayment, or other related correspondence, to:',
          },
          {
            type: 'highlightBox',
            title: `${v.advocateName} — ${v.lawFirmName}`,
            lines: [
              `Address: ${v.lawFirmAddress}`,
              `Email: ${v.advocateEmail}`,
              `Contact No.: ${v.advocateMobile}`,
              '(with a copy to the client, wherever considered necessary)',
            ],
          },
          { type: 'sectionHeading', text: '4. Request for Amicable Resolution' },
          {
            type: 'paragraph',
            text: 'Our client is desirous of resolving the outstanding financial obligations and requests your institution to consider the circumstances explained above and provide reasonable assistance/time for regularisation, restructuring, settlement, or any other appropriate repayment arrangement available under your applicable policies.',
          },
          {
            type: 'paragraph',
            text: 'You are requested to communicate the available options to the undersigned so that the same may be discussed with our client and an appropriate course of action may be mutually explored.',
          },
          { type: 'sectionHeading', text: '5. Authorization' },
          {
            type: 'paragraph',
            text: `For the avoidance of doubt, an Authorization Letter executed by our client in favour of ${v.lawFirmName} is enclosed herewith, authorizing us to represent and communicate on his/her behalf in relation to the aforesaid financial matters. The scope of such authorization is limited to representation, communication, correspondence, obtaining account-related information/documents, discussing repayment/settlement options, and facilitating resolution of the financial matter.`,
          },
          {
            type: 'paragraph',
            text: "The authorization does not confer any authority upon the representatives to operate the client's bank account, withdraw or transfer funds, incur financial liabilities on behalf of the client, execute any settlement binding upon the client without his/her express consent, or undertake any transaction requiring separate specific authorization. You are requested to kindly acknowledge and take the enclosed Authorization Letter on record.",
          },
          { type: 'sectionHeading', text: '6. Reservation of Rights' },
          {
            type: 'paragraph',
            text: 'Nothing contained herein shall be construed as an admission of any amount, liability, claim, interest, charges, or other demand except to the extent expressly admitted in writing by our client. Our client reserves all rights and remedies available to him/her under applicable law.',
          },
          {
            type: 'paragraph',
            text: 'Kindly acknowledge receipt of this communication and confirm that our representation has been noted in your records.',
          },
          {
            type: 'signOff',
            lines: [
              `For ${v.lawFirmName}`,
              v.advocateName,
              `Designation: ${v.advocateDesignation}`,
              `Enrollment No.: ${v.advocateEnrollmentNo}`,
              `Address: ${v.lawFirmAddress}`,
              `Email: ${v.advocateEmail} | Contact: ${v.advocateMobile}`,
              `Enclosure: Authorization Letter executed by Mr./Ms. ${v.clientName}`,
            ],
          },
        ],
      },
      {
        pageTitle: 'Page 2 · Enclosed Letter of Authorization',
        blocks: [
          { type: 'sectionHeading', text: 'LETTER OF AUTHORIZATION' },
          { type: 'metaLine', text: `Date: ${v.date}\nTO WHOMSOEVER IT MAY CONCERN` },
          {
            type: 'paragraph',
            text: `I, Mr./Ms. ${v.clientName}, S/o/D/o/W/o ${v.parentOrSpouseName}, residing at ${v.clientAddress}, hereby authorize ${v.lawFirmName}, having its office at ${v.lawFirmAddress}, and its designated representatives/advocates, to represent and correspond with ${v.bankName} in relation to my Loan/Account No. ${v.loanAccountNo} and matters connected therewith.`,
          },
          { type: 'paragraph', text: 'I hereby authorize the said representatives to:' },
          {
            type: 'bulletList',
            items: [
              'Communicate and correspond with the Bank/NBFC/Financial Institution on my behalf in relation to the aforesaid account.',
              'Receive and respond to communications, notices, demands, statements, and other correspondence relating to the aforesaid financial matter.',
              'Obtain and seek relevant account statements, outstanding details, transaction particulars, notices, correspondence, and other documents/information relating to the aforesaid account, subject to applicable requirements.',
              'Discuss and communicate with the concerned officials regarding the outstanding dues and my present financial circumstances.',
              'Discuss possible repayment, regularisation, restructuring, settlement, or other mutually acceptable resolution options on my behalf.',
              'Make representations and submit necessary correspondence/documents for the purpose of facilitating an amicable resolution of the matter.',
              'Receive communications from the concerned Bank/NBFC/Financial Institution and communicate the same to me.',
            ],
          },
          {
            type: 'paragraph',
            text: 'I understand that the representatives are authorized to negotiate and communicate on my behalf; however, no settlement, waiver, restructuring arrangement, admission of liability, or other legally binding financial commitment shall be treated as finally accepted by me unless separately approved/confirmed by me in writing.',
          },
          {
            type: 'paragraph',
            text: 'This authorization is limited to the above-mentioned financial matter and shall remain valid until revoked by me in writing or until the matter is concluded, whichever is earlier.',
          },
          {
            type: 'paragraph',
            text: `I hereby request ${v.bankName} to recognize ${v.lawFirmName} as my authorized representative for the aforesaid matter and to correspond with them accordingly. I confirm that I have voluntarily issued this Authorization Letter and that the contents herein are true and correct to the best of my knowledge.`,
          },
          {
            type: 'referenceBlock',
            title: 'Executed by Borrower / Client:',
            items: [
              { label: 'Signature of Client', value: '______________________' },
              { label: 'Name', value: `Mr./Ms. ${v.clientName}` },
              { label: 'Loan/Account No.', value: v.loanAccountNo },
              { label: 'Mobile No.', value: v.clientMobile },
              { label: 'Email', value: v.clientEmail },
              { label: 'Address', value: v.clientAddress },
              { label: 'Date & Place', value: `${v.date} · ${v.city}` },
            ],
          },
          {
            type: 'signOff',
            lines: [
              'Accepted for Representation by:',
              v.lawFirmName,
              'Signature: ______________________',
              `Name: ${v.advocateName}`,
              `Designation: ${v.advocateDesignation}`,
            ],
          },
        ],
      },
    ],
  },

  /* ============================================================================
   * 4. intimation of preferred location & communication - Through V C & Associates.docx (SOP Step 9)
   * ============================================================================ */
  {
    id: 'step9-preferred-location-vca',
    number: 4,
    filename: 'intimation of preferred location & communication - Through V C & Associates.docx',
    shortLabel: '04 · Preferred Location (VCA)',
    title: 'Intimation of Preferred Location & Communication Details (Through VC & Associates)',
    sopStage: 'STEP_9',
    sopStageLabel: 'SOP Step 9 · Follow-Up on VC & Associates Letterhead (+1 Week)',
    docCode: 'VCA/SOP-09/PREF-LOCATION',
    hasLetterhead: true,
    footerType: 'GURUGRAM_ONLY',
    fields: [
      { key: 'date', label: 'Date', type: 'text' },
      { key: 'bankName', label: 'Name of Bank / NBFC / Financial Institution', type: 'text' },
      { key: 'bankAddress', label: 'Bank / Branch Address', type: 'text' },
      { key: 'clientName', label: 'Borrower Name', type: 'text' },
      { key: 'loanAccountNo', label: 'Loan Account No.', type: 'text' },
      { key: 'loanType', label: 'Loan Type', type: 'text' },
      { key: 'preferredLocation', label: 'Preferred Meeting Location (Clause 1)', type: 'textarea', wide: true },
      { key: 'repAddress', label: 'VC & Associates Office Address', type: 'text', wide: true },
      { key: 'repContact', label: 'VC & Associates Contact No.', type: 'text' },
      { key: 'repEmail', label: 'VC & Associates Email ID', type: 'text' },
      { key: 'commThroughRep', label: 'Prefer Routine Communication Through Authorized Representative', type: 'checkbox' },
      { key: 'preferredEmail', label: 'Preferred Email', type: 'text' },
      { key: 'preferredMobile', label: 'Preferred Mobile', type: 'text' },
    ],
    getDefaultValues: (c) => ({
      date: todayDDMMYYYY(),
      bankName: c?.lender?.bank || '[NAME OF BANK / NBFC / FINANCIAL INSTITUTION]',
      bankAddress: c?.lender?.branch || '[Address]',
      clientName: c?.client?.name || '______________________',
      loanAccountNo: c?.loan?.accountNo || '__________________',
      loanType: c?.loan?.type || '_________________________',
      preferredLocation: c?.sop?.preferredLocation || VCA_DEFAULT_OFFICE_GURUGRAM,
      repAddress: VCA_DEFAULT_OFFICE_GURUGRAM,
      repContact: '+91 90356 73295',
      repEmail: 'legal_team@vcassociates.legal | vipin@vcassociates.legal',
      commThroughRep: true,
      preferredEmail: c?.client?.email || 'legal_team@vcassociates.legal',
      preferredMobile: c?.sop?.callForwardingNo || '+91 90356 73295',
    }),
    buildPages: (v) => [
      {
        pageTitle: 'Preferred Location & Communication Intimation (VC & Associates)',
        blocks: [
          { type: 'metaLine', text: `Date: ${v.date}` },
          {
            type: 'addressee',
            lines: [
              'To,',
              'The Authorized Officer / Recovery Officer / Nodal Officer',
              v.bankName,
              v.bankAddress,
            ],
          },
          {
            type: 'subject',
            text: `Subject: Intimation of Preferred Location and Communication Details in relation to Loan Account No. ${v.loanAccountNo}`,
          },
          {
            type: 'referenceBlock',
            items: [
              { label: 'Borrower', value: v.clientName },
              { label: 'Loan Account No.', value: v.loanAccountNo },
              { label: 'Loan Type', value: v.loanType },
            ],
          },
          { type: 'salutation', text: 'Dear Sir/Madam,' },
          {
            type: 'paragraph',
            text: 'We, VC & ASSOCIATES, Advocates and consultants, acting pursuant to the authority provided by the above-named borrower, issue this communication for the purpose of facilitating orderly communication and resolution of the aforesaid loan account.',
          },
          {
            type: 'paragraph',
            text: 'The borrower is presently facing repayment difficulties and is actively exploring a lawful resolution of the outstanding financial obligation with the concerned lender.',
          },
          { type: 'sectionHeading', text: '1. Preferred location for physical meetings' },
          {
            type: 'paragraph',
            text: 'For any physical meeting, discussion, document exchange or other interaction which the lender proposes to undertake with the borrower, the borrower’s preferred location is:',
          },
          {
            type: 'highlightBox',
            title: 'Preferred Meeting Location:',
            lines: [v.preferredLocation],
          },
          {
            type: 'paragraph',
            text: 'Alternatively, where appropriate and mutually convenient, the borrower may communicate through the following authorized representative:',
          },
          {
            type: 'highlightBox',
            title: 'VC & ASSOCIATES, Advocates and consultants',
            lines: [
              `Address: ${v.repAddress}`,
              `Contact: ${v.repContact}`,
              `Email: ${v.repEmail}`,
            ],
          },
          { type: 'sectionHeading', text: '2. Preferred mode of communication' },
          {
            type: 'paragraph',
            text: 'The borrower requests that routine communications relating to the loan account may preferably be made through:',
          },
          {
            type: 'paragraph',
            text: `${v.commThroughRep ? '☑' : '☐'} Communication through authorized representative\nPreferred Email: ${v.preferredEmail}   |   Preferred Mobile: ${v.preferredMobile}`,
          },
          {
            type: 'paragraph',
            text: 'Where a physical meeting is considered necessary, the borrower requests reasonable prior intimation specifying the proposed date, time, location and purpose of the meeting.',
          },
          { type: 'sectionHeading', text: '3. Communication with authorized representative' },
          {
            type: 'paragraph',
            text: 'The borrower has authorized VC & ASSOCIATES, Advocates and consultants to assist in communications concerning the resolution of the loan account. A copy of the relevant Letter of Authority/Authorization is enclosed. Accordingly, the lender may communicate with the authorized representative regarding resolution discussions to the extent permitted by the authority granted by the borrower and applicable law.',
          },
          { type: 'sectionHeading', text: '4. Request concerning recovery visits' },
          {
            type: 'paragraph',
            text: 'The borrower requests that unnecessary or repeated physical visits to the residence, workplace or other locations not designated for such interaction be avoided where the matter can reasonably be addressed through appropriate communication channels. Any physical visit, where lawfully undertaken, should be conducted by duly authorized personnel and in accordance with applicable RBI directions, fair-practice requirements and applicable law. This request is intended to facilitate orderly communication and shall not be construed as an attempt to prevent or obstruct any lawful recovery or legal proceeding.',
          },
          { type: 'sectionHeading', text: '5. Resolution discussions' },
          {
            type: 'paragraph',
            text: 'The borrower remains willing to participate in bona-fide discussions with the lender for resolving the outstanding account. Accordingly, the lender is requested to provide details of the concerned authorized officer/nodal officer so that appropriate discussions may be initiated.',
          },
          { type: 'sectionHeading', text: '6. Reservation of rights' },
          {
            type: 'paragraph',
            text: 'This communication does not constitute:',
          },
          {
            type: 'bulletList',
            items: [
              'an unconditional admission of the amount claimed;',
              'a waiver of any legal or contractual rights;',
              'a promise to make payment by any particular date unless separately agreed in writing; or',
              'an objection to any lawful proceedings initiated in accordance with applicable law.',
            ],
          },
          {
            type: 'paragraph',
            text: 'All rights and remedies of the borrower are expressly reserved. Kindly update your records accordingly and acknowledge receipt of this notice.',
          },
          {
            type: 'signOff',
            lines: ['REGARDS', 'VC & ASSOCIATES', 'Advocates and consultants'],
          },
        ],
      },
    ],
  },

  /* ============================================================================
   * 5. C & D Template.docx (SOP Step 11)
   * ============================================================================ */
  {
    id: 'step11-cease-and-desist',
    number: 5,
    filename: 'C & D Template.docx',
    shortLabel: '05 · Cease & Desist (Harassment)',
    title: 'Cease & Desist Notice Against Harassment & Improper Recovery Practices',
    sopStage: 'STEP_11_12',
    sopStageLabel: 'SOP Step 11 · Recovery Harassment & Escalation Handling',
    docCode: 'VCA/SOP-11/CEASE-DESIST',
    hasLetterhead: true,
    footerType: 'TWO_CITIES',
    fields: [
      { key: 'date', label: 'Date', type: 'text' },
      { key: 'bankName', label: 'Name of Bank / NBFC / Financial Institution', type: 'text' },
      { key: 'clientName', label: 'Client Name', type: 'text' },
      { key: 'loanAccountNo', label: 'Account Number', type: 'text' },
      { key: 'agentName', label: 'Name of Person / Recovery Agent (if known)', type: 'text' },
      { key: 'agentMobile', label: 'Recovery Agent Mobile No.', type: 'text' },
      { key: 'harassmentConduct', label: 'Conduct Complained Of', type: 'textarea', wide: true },
      { key: 'includeThirdPartyContact', label: 'Include Clause: Third Parties Were Contacted', type: 'checkbox' },
      { key: 'thirdPartyTarget', label: 'Third Parties Contacted', type: 'text' },
      { key: 'thirdPartyAction', label: 'Improper Action Towards Third Parties', type: 'text' },
      { key: 'includeAbusiveLanguage', label: 'Include Clause: Particular Person Was Abusive', type: 'checkbox' },
      { key: 'abuseType', label: 'Type of Language Used', type: 'text' },
      { key: 'abuseTarget', label: 'Target of Abusive Language', type: 'text' },
      { key: 'includeAdvocateDiscourtesy', label: 'Include Clause: Discourtesy Towards Legal Representatives', type: 'checkbox' },
      { key: 'includeFieldVisits', label: 'Include Clause: Unlawful / Intimidating Field Visits', type: 'checkbox' },
      { key: 'visitPlace', label: 'Place of Visit / Attempted Visit', type: 'text' },
      { key: 'rbiProvisionText', label: 'Specific RBI / Regulatory Provision', type: 'textarea', wide: true },
    ],
    getDefaultValues: (c) => ({
      date: todayDDMMYYYY(),
      bankName: c?.lender?.bank || '[NAME OF BANK / NBFC / FINANCIAL INSTITUTION]',
      clientName: c?.client?.name || '[CLIENT NAME]',
      loanAccountNo: c?.loan?.accountNo || '[ACCOUNT NUMBER]',
      agentName: c?.lender?.officer || 'Unknown Recovery Agent / Calling Executive',
      agentMobile: c?.lender?.officerContact || '+91 9XXXXXXXXX',
      harassmentConduct:
        'repeated calls at odd hours, threatening communications, abusive and intimidating language, coercive recovery pressure, and threats of public humiliation',
      includeThirdPartyContact: true,
      thirdPartyTarget: 'family members, relatives, and workplace colleagues',
      thirdPartyAction: 'disclosed confidential loan account information and used such contact to exert improper pressure upon our Client',
      includeAbusiveLanguage: true,
      abuseType: 'abusive, insulting, threatening and derogatory',
      abuseTarget: 'family members and authorised legal representatives',
      includeAdvocateDiscourtesy: true,
      includeFieldVisits: true,
      visitPlace: c?.client?.address || 'the residence and workplace of our Client',
      rbiProvisionText:
        'Under the Reserve Bank of India (RBI) Master Circular / Directions on Fair Practices Code and Outsourced Recovery Agents (including Circular DOR.ORG.REC.65/21.04.158/2022-23 dated 12 August 2022), regulated entities and their recovery agents are strictly prohibited from resorting to intimidation or harassment of any kind, either verbal or physical, against any person in their debt collection efforts.',
    }),
    buildPages: (v) => {
      const blocks = [
        { type: 'metaLine', text: `Date: ${v.date}` },
        {
          type: 'addressee',
          lines: [
            'To,',
            v.bankName,
            'Through the Branch Manager / Nodal Officer / Grievance Redressal Officer / Authorised Representative',
          ],
        },
        {
          type: 'subject',
          text: `Subject: CEASE & DESIST NOTICE against harassment, intimidation, abusive conduct, unauthorised disclosure and improper recovery practices in relation to ${v.clientName} - Account No. ${v.loanAccountNo}`,
        },
        { type: 'salutation', text: 'Sir/Madam,' },
        {
          type: 'paragraph',
          text: `We, VC & Associates, Advocates & Legal Consultants, issue the present Cease & Desist Notice on behalf of our client Mr./Ms. ${v.clientName} (“our Client”), in relation to the conduct of ${v.agentName}, Mobile No. ${v.agentMobile}, who has represented himself/herself as being associated with or acting on behalf of ${v.bankName} in connection with the aforesaid account.`,
        },
        {
          type: 'paragraph',
          text: `Our Client has instructed us that the aforesaid individual and/or persons acting on behalf of your institution have repeatedly contacted our Client in connection with the alleged financial liability and have engaged in ${v.harassmentConduct}. The conduct complained of has caused considerable distress and apprehension to our Client.`,
        },
      ];

      if (v.includeThirdPartyContact) {
        blocks.push({
          type: 'paragraph',
          text: `It has further been brought to our notice that persons acting on behalf of your institution have contacted and/or attempted to contact our Client's ${v.thirdPartyTarget} in relation to the alleged dues and have ${v.thirdPartyAction}. Such conduct is expressly objected to.`,
        });
      }
      if (v.includeAbusiveLanguage) {
        blocks.push({
          type: 'paragraph',
          text: `During the aforesaid communications, the concerned person is alleged to have used ${v.abuseType} language and adopted an intimidating manner towards our Client and/or ${v.abuseTarget}. Such conduct, if continued or established from the available evidence, is wholly unacceptable and cannot be justified as a legitimate method of recovery.`,
        });
      }
      if (v.includeAdvocateDiscourtesy) {
        blocks.push({
          type: 'paragraph',
          text: 'It is further brought to our notice that when representatives/associates of our office attempted to communicate with the concerned person in their professional capacity, the said person adopted an inappropriate and discourteous manner. Any communication with legal representatives acting on behalf of our Client is required to remain professional, lawful and respectful.',
        });
      }
      if (v.includeFieldVisits) {
        blocks.push({
          type: 'paragraph',
          text: `Our Client has further informed us of visits and/or attempted visits by persons claiming to represent your institution at ${v.visitPlace}. Any future visit, if legally permissible, must be conducted through duly authorised personnel and strictly in accordance with applicable law and regulatory requirements, without intimidation, humiliation, public disclosure or coercion.`,
        });
      }

      blocks.push(
        {
          type: 'paragraph',
          text: 'The conduct complained of is expressly objected to. Recovery of a financial liability, irrespective of the existence or otherwise of any outstanding amount, does not authorise a lender, its employees, recovery agents, outsourced agencies or representatives to employ unlawful, threatening, abusive, humiliating or coercive methods.',
        },
        {
          type: 'paragraph',
          text: 'The applicable regulatory framework governing regulated entities and recovery agents requires recovery activity to be undertaken in a manner consistent with applicable law and fair recovery practices. Your institution remains responsible for ensuring that persons engaged or authorised by it for recovery purposes comply with the applicable regulatory requirements and do not resort to harassment, intimidation or improper conduct.',
        },
        {
          type: 'paragraph',
          text: `${v.rbiProvisionText} The present Notice is therefore being issued calling upon your institution to immediately examine the conduct complained of and ensure that all persons acting on its behalf strictly comply with the applicable regulatory directions, internal recovery policies and requirements of law.`,
        },
        {
          type: 'paragraph',
          text: 'To the extent the communications complained of involve threats, intentional insults, intimidation, unlawful disclosure of information, invasion of privacy or any other unlawful conduct, our Client reserves the right to pursue such remedies as may be available under the Bharatiya Nyaya Sanhita, 2023, applicable data/privacy laws, regulatory framework and other applicable law, depending upon the precise facts and evidence.',
        },
        {
          type: 'paragraph',
          text: 'Our Client has preserved and/or is in possession of relevant call recordings, call logs, screenshots, messages, emails, correspondence and other documentary/electronic material concerning the conduct complained of. The same may be relied upon before the appropriate authority or forum, subject to their admissibility and proof in accordance with law.',
        },
        { type: 'sectionHeading', text: 'RELEVANT JUDICIAL PRECEDENTS' },
        {
          type: 'paragraph',
          text: "Our Client relies, inter alia, upon the principles laid down by the Hon'ble Supreme Court in matters concerning lawful recovery practices, including:\n(a) ICICI Bank Ltd. v. Prakash Kaur & Ors., (2007) 2 SCC 711; and\n(b) ICICI Bank Ltd. v. Shanti Devi Sharma & Ors., (2008) 5 SCC 688.\nThe applicability of the aforesaid and other judicial precedents shall depend upon the facts and circumstances of the present matter.",
        },
        { type: 'sectionHeading', text: 'CEASE & DESIST / DEMANDS' },
        {
          type: 'paragraph',
          text: 'In view of the foregoing, you are hereby called upon to immediately CEASE AND DESIST from any unlawful, abusive, threatening, intimidating, humiliating, coercive or harassing conduct towards our Client. You are specifically called upon to ensure that no employee, recovery agent, collection agency, field executive, outsourced service provider or other person acting on behalf of your institution:',
        },
        {
          type: 'bulletList',
          items: [
            '(a) uses abusive, vulgar, insulting, threatening or intimidating language or behaviour towards our Client or any person representing our Client;',
            '(b) makes repeated or unreasonable communications for the purpose of exerting pressure upon our Client;',
            "(c) contacts our Client's family members, relatives, employer, colleagues, friends or other third parties for the purpose of harassment, intimidation or exerting improper pressure, except to the extent expressly permitted by applicable law;",
            "(d) discloses or threatens to disclose our Client's personal, financial, loan or account-related information to any person who is not legally entitled to receive such information;",
            '(e) undertakes any field visit or other recovery activity in a manner that causes intimidation, humiliation, public embarrassment or harassment; or',
            "(f) communicates with our Client's advocates or authorised representatives in an abusive, threatening or unprofessional manner.",
          ],
        },
        {
          type: 'paragraph',
          text: 'You are further called upon to identify the concerned person/agent, including his/her designation, agency or organisation, and confirm the capacity in which such person has been communicating with our Client.',
        },
        {
          type: 'paragraph',
          text: 'You are called upon to conduct an immediate internal inquiry into the conduct complained of and take such corrective or disciplinary action as may be warranted. A written response confirming the action taken shall be provided to our office within 7 (Seven) days from receipt of this Notice.',
        },
        {
          type: 'paragraph',
          text: 'You are further called upon to ensure that all future communications concerning the aforesaid account are made directly with our Client and/or her/his duly authorised legal representatives through lawful, professional and appropriate channels.',
        },
        {
          type: 'paragraph',
          text: 'You are also called upon to preserve all relevant records, including call logs, call recordings, agent-allocation records, recovery instructions, internal communications, field-visit records, messages, emails and other electronic or documentary material relating to the communications and conduct complained of.',
        },
        { type: 'sectionHeading', text: 'TAKE NOTICE' },
        {
          type: 'paragraph',
          text: 'Take notice that any continuation of the aforesaid conduct after receipt of this Notice shall be treated as a matter of serious concern. In such event, our Client shall be entitled to initiate such appropriate legal, regulatory, civil and/or criminal proceedings as may be available under applicable law against the persons responsible and, where legally sustainable, against the concerned entity/persons liable for such conduct.',
        },
        {
          type: 'paragraph',
          text: 'Such remedies may include, as appropriate, approaching the competent police authorities, the concerned grievance redressal authority, the Reserve Bank of India under the applicable regulatory framework, the appropriate Ombudsman/consumer forum or other competent authority, as well as seeking appropriate relief including injunction, damages, compensation and other remedies available in law.',
        },
        {
          type: 'paragraph',
          text: 'For the avoidance of doubt, nothing contained in this Notice shall be construed as an admission, acknowledgment or acceptance of the alleged financial liability or the amount claimed by your institution. All rights, objections, defences, claims and remedies available to our Client in respect of the underlying financial transaction are expressly reserved.',
        },
        {
          type: 'paragraph',
          text: 'You are accordingly called upon to take immediate corrective measures, cease the conduct complained of and provide a written response within 7 (Seven) days from receipt of this Notice. This Notice is issued without prejudice to all rights and remedies available to our Client under law and equity. Kindly take immediate note of the above and govern yourselves accordingly.',
        },
        {
          type: 'signOff',
          lines: ['Regards,', 'VC & ASSOCIATES', 'Advocates & Legal Consultants'],
        },
      );

      return [{ pageTitle: 'Cease & Desist Notice (Recovery Harassment)', blocks }];
    },
  },

  /* ============================================================================
   * 6. Family Declaration through VC & Associates.docx (SOP Step 11)
   * ============================================================================ */
  {
    id: 'step11-family-declaration',
    number: 6,
    filename: 'Family Declaration through VC & Associates.docx',
    shortLabel: '06 · Family Harassment C&D',
    title: 'Cease & Desist Notice Against Unwarranted Communication with Family Members / Third Parties',
    sopStage: 'STEP_11_12',
    sopStageLabel: 'SOP Step 11 · Family / Third-Party Protection Declaration',
    docCode: 'VCA/SOP-11/FAMILY-DEC',
    hasLetterhead: true,
    footerType: 'TWO_CITIES',
    fields: [
      { key: 'date', label: 'Date', type: 'text' },
      { key: 'officeAddress', label: 'VC & Associates Office Address', type: 'text', wide: true },
      { key: 'bankName', label: 'Name of Bank / NBFC / Financial Institution', type: 'text' },
      { key: 'recoveryAgencyName', label: 'Name of Recovery Agency / Agent (if applicable)', type: 'text' },
      { key: 'clientName', label: 'Borrower Full Name', type: 'text' },
      { key: 'loanAccountNo', label: 'Loan Account No.', type: 'text' },
      { key: 'loanType', label: 'Loan Type', type: 'text' },
      { key: 'contactMethod', label: 'Manner of Contact (calling / visiting / messaging)', type: 'text' },
      { key: 'familyRelation', label: 'Family Relationship (mother/father/spouse/son/daughter)', type: 'text' },
      { key: 'familyMemberDetails', label: 'Family Member Name(s) & Relationship (SOP Annexure B)', type: 'textarea', wide: true },
      { key: 'clientSpecificFacts', label: 'Client-Specific Facts (Frequency, Dates, Place, Disclosure)', type: 'textarea', wide: true },
      { key: 'nonLiabilityStatus', label: 'Non-Liability Status of Family Member', type: 'text', wide: true },
      { key: 'continuedConductWarning', label: 'Specific Conduct Warned Against', type: 'text', wide: true },
    ],
    getDefaultValues: (c) => ({
      date: todayDDMMYYYY(),
      officeAddress: VCA_DEFAULT_OFFICE_GURUGRAM,
      bankName: c?.lender?.bank || '[NAME OF BANK / NBFC / FINANCIAL INSTITUTION]',
      recoveryAgencyName: c?.lender?.officer ? `${c.lender.officer} & Associated Recovery Agency` : 'Concerned Outsourced Recovery Agency',
      clientName: c?.client?.name || '[CLIENT FULL NAME]',
      loanAccountNo: c?.loan?.accountNo || '[__________]',
      loanType: c?.loan?.type || '[Loan Type]',
      contactMethod: 'repeatedly calling, messaging, and approaching',
      familyRelation: 'family members and immediate relatives',
      familyMemberDetails: c?.sop?.familyMembers || 'Mrs. Sunita (Wife), Mr. Rohan (Son)',
      clientSpecificFacts:
        'Recovery agents claiming to represent the lender have made repeated calls and unannounced visits to the family residence over the past week, disclosing confidential loan particulars to family members and attempting to coerce payment through intimidation.',
      nonLiabilityStatus:
        'not a borrower, not a co-borrower, not a guarantor, not a co-applicant, and not otherwise contractually liable for the aforesaid loan',
      continuedConductWarning:
        'unwarranted calls, repeated visits, threatening communication, intimidation, or disclosure of loan information to third parties',
    }),
    buildPages: (v) => [
      {
        pageTitle: 'Family Declaration & Third-Party Harassment C&D',
        blocks: [
          {
            type: 'metaLine',
            text: `From:\nVC & ASSOCIATES, Advocates & Legal Consultants\nAddress: ${v.officeAddress}\nDate: ${v.date}`,
          },
          {
            type: 'addressee',
            lines: [
              'To Whomsoever It May Concern:',
              `1. The Authorized Officer / Recovery Officer / Nodal Officer — ${v.bankName}`,
              'AND',
              `2. The Concerned Recovery Agency / Recovery Agent — ${v.recoveryAgencyName}`,
            ],
          },
          {
            type: 'subject',
            text: `Subject: Cease and Desist Notice against Harassment / Unwarranted Communication with Family Members / Third Parties in relation to Loan Account No. ${v.loanAccountNo}`,
          },
          {
            type: 'referenceBlock',
            items: [
              { label: 'Borrower', value: v.clientName },
              { label: 'Loan Account No.', value: v.loanAccountNo },
              { label: 'Loan Type', value: v.loanType },
            ],
          },
          { type: 'salutation', text: 'Sir/Madam,' },
          {
            type: 'paragraph',
            text: `We, VC & ASSOCIATES, Advocates & Legal Consultants, represent ${v.clientName} in relation to the aforesaid loan account and issue the present communication concerning the manner in which recovery-related communications are being made with persons other than the borrower.`,
          },
          {
            type: 'paragraph',
            text: `It has been brought to our attention that persons claiming to be recovery agents/representatives of ${v.bankName} have been ${v.contactMethod} the borrower's ${v.familyRelation}, namely ${v.familyMemberDetails}, in connection with the borrower's loan account.`,
          },
          {
            type: 'paragraph',
            text: v.clientSpecificFacts,
          },
          {
            type: 'paragraph',
            text: `The concerned family member / third party is ${v.nonLiabilityStatus}, as applicable. Accordingly, recovery-related communication should not be used as a means of causing unnecessary pressure, intimidation, humiliation or intrusion into the privacy of such person.`,
          },
          {
            type: 'paragraph',
            text: "The lender and its recovery agents are required to conduct recovery activities in accordance with applicable regulatory requirements and law. RBI directions and guidance prohibit lenders and their agents from resorting to intimidation or harassment, including conduct intended to humiliate persons publicly or intrude into the privacy of borrowers' family members, referees and friends.",
          },
          {
            type: 'paragraph',
            text: "Accordingly, you are hereby called upon to immediately cease any unnecessary, repeated, threatening, intimidating or otherwise inappropriate communication with the aforesaid family member / third party in connection with the borrower's loan account.",
          },
          {
            type: 'paragraph',
            text: "All future recovery-related communications concerning the loan account may be directed to the borrower through the appropriate and lawful communication channels. Where communication with a third party is legally permissible or genuinely necessary for a legitimate purpose, the same must be conducted strictly in accordance with applicable law and regulatory requirements and without harassment, intimidation, humiliation or improper disclosure of the borrower's financial information.",
          },
          {
            type: 'paragraph',
            text: 'You are further requested to ensure that your employees, recovery agents, representatives, collection agencies and other persons acting on your behalf are appropriately instructed in this regard.',
          },
          {
            type: 'paragraph',
            text: "In the event any person claiming to represent the lender visits the residence or any other premises in connection with the aforesaid loan account, such person is requested to identify themselves and, where applicable, provide the relevant identification and authorization details in accordance with the lender's applicable procedures and regulatory requirements.",
          },
          {
            type: 'paragraph',
            text: `Any continued instances of ${v.continuedConductWarning}, despite receipt of this notice, shall be duly documented and may be brought to the attention of the lender's grievance redressal mechanism and the appropriate regulatory, statutory or judicial authority, as may be advised and available in law.`,
          },
          {
            type: 'paragraph',
            text: 'The borrower and the affected family member / third party reserve all rights and remedies available to them under applicable law in respect of any unlawful conduct, harassment, intimidation, privacy intrusion or other actionable conduct that may occur.',
          },
          {
            type: 'paragraph',
            text: 'This communication is issued without prejudice to all rights and contentions of the borrower and the affected family member / third party, and nothing contained herein shall be construed as a waiver of any legal or contractual rights.',
          },
          {
            type: 'paragraph',
            text: 'You are requested to take immediate note of the above and ensure that the concerned persons are instructed accordingly. Kindly acknowledge receipt of this communication and confirm that the matter has been noted by the concerned department.',
          },
          {
            type: 'signOff',
            lines: ['Regards,', 'For VC & ASSOCIATES', 'Advocates & Legal Consultants', 'Authorized Signatory'],
          },
        ],
      },
    ],
  },

  /* ============================================================================
   * 7. Demand Notice Template.docx (SOP Step 12)
   * ============================================================================ */
  {
    id: 'step12-demand-notice-reply',
    number: 7,
    filename: 'Demand Notice Template.docx',
    shortLabel: '07 · Reply to Demand Notice',
    title: 'Reply to Demand / Legal Notice (VC & Associates)',
    sopStage: 'STEP_11_12',
    sopStageLabel: 'SOP Step 12 · Legal Notice Reply & Reconciliation Demand',
    docCode: 'VCA/SOP-12/DEMAND-REPLY',
    hasLetterhead: true,
    footerType: 'TWO_CITIES',
    fields: [
      { key: 'date', label: 'Reply Date', type: 'text' },
      { key: 'bankName', label: 'Name of Bank / NBFC / Financial Institution / Creditor', type: 'text' },
      { key: 'opposingCounsel', label: 'Name of Opposing Advocate / Legal Counsel (if applicable)', type: 'text' },
      { key: 'noticeDate', label: 'Demand / Legal Notice Date', type: 'text' },
      { key: 'facilityType', label: 'Loan / Credit Card / Facility Type', type: 'text' },
      { key: 'loanAccountNo', label: 'Account Number', type: 'text' },
      { key: 'noticeRefNo', label: 'Notice Reference Number', type: 'text' },
      { key: 'clientName', label: 'Client Full Name', type: 'text' },
      { key: 'claimedAmount', label: 'Alleged Outstanding Amount in Notice (Rs.)', type: 'text' },
      { key: 'defermentReason', label: 'Specific Reason for Financial Difficulty', type: 'textarea', wide: true },
      { key: 'includeCriminalSection', label: 'Retain Clause: Specific BNS 2023 Criminal Section Invoked', type: 'checkbox' },
      { key: 'bnsSection', label: 'Bharatiya Nyaya Sanhita, 2023 Section(s)', type: 'text' },
      { key: 'includeCheatingDenial', label: 'Retain Clause: Dispute Cheating / Criminal Breach of Trust', type: 'checkbox' },
      { key: 'includeWillingToSettle', label: 'Retain Clause: Client Willing to Explore OTS / Settlement', type: 'checkbox' },
      { key: 'includePaymentProposal', label: 'Retain Clause: Payment Proposal Subject to Reconciliation', type: 'checkbox' },
      { key: 'includeHarassmentClause', label: 'Retain Clause: Recovery Agent Harassment Objections', type: 'checkbox' },
      { key: 'includeCibilClause', label: 'Retain Clause: CIBIL / Credit Reporting Accuracy', type: 'checkbox' },
    ],
    getDefaultValues: (c) => ({
      date: todayDDMMYYYY(),
      bankName: c?.lender?.bank || '[NAME OF BANK / NBFC / FINANCIAL INSTITUTION / CREDITOR]',
      opposingCounsel: c?.lender?.officer ? `Through Legal Counsel / ${c.lender.officer}` : 'Through its Authorised Representative / Legal Counsel',
      noticeDate: c?.loan?.npaDate ? fmtDate(c.loan.npaDate) : '[DATE]',
      facilityType: c?.loan?.type || 'loan/credit card/financial facility',
      loanAccountNo: c?.loan?.accountNo || '[ACCOUNT NUMBER]',
      noticeRefNo: c?.legal?.caseRef || 'REF/LEGAL/2026/01',
      clientName: c?.client?.name || '[CLIENT NAME]',
      claimedAmount: c?.loan?.outstanding ? Number(c.loan.outstanding).toLocaleString('en-IN') : '[AMOUNT]',
      defermentReason:
        c?.sop?.defermentReason ||
        'unforeseen financial hardship, medical expenditure, and temporary cash-flow disruption',
      includeCriminalSection: true,
      bnsSection: '316 / 318',
      includeCheatingDenial: true,
      includeWillingToSettle: true,
      includePaymentProposal: true,
      includeHarassmentClause: true,
      includeCibilClause: true,
    }),
    buildPages: (v) => {
      const blocks = [
        { type: 'metaLine', text: `Date: ${v.date}` },
        {
          type: 'addressee',
          lines: ['To,', v.bankName, v.opposingCounsel],
        },
        {
          type: 'subject',
          text: `Subject: Reply to Demand/Legal Notice dated ${v.noticeDate} in respect of alleged outstanding dues under ${v.facilityType} Account No. ${v.loanAccountNo} - Ref. No. ${v.noticeRefNo}`,
        },
        { type: 'salutation', text: 'Sir/Madam,' },
        {
          type: 'paragraph',
          text: `We, VC & Associates, Advocates & Legal Consultants, represent and act for and on behalf of our client ${v.clientName} (“our Client”), under her/his instructions and authority, and hereby issue the present reply to your Demand/Legal Notice dated ${v.noticeDate} (“Notice”) concerning the alleged outstanding amount under the aforesaid account.`,
        },
        {
          type: 'paragraph',
          text: 'At the outset, our Client denies the allegations, averments, assertions, demands and contentions contained in the Notice, except to the extent specifically admitted herein. Any statement or allegation not expressly admitted shall be treated as denied.',
        },
        {
          type: 'paragraph',
          text: `Our Client acknowledges having availed/entered into the ${v.facilityType} referred to in the Notice. However, the alleged outstanding amount of Rs. ${v.claimedAmount}/- is not admitted in its present form. The amount claimed is subject to verification and reconciliation with the complete account statement, contractual documents and details of all payments, credits, interest, charges, fees, penalties, taxes and other amounts allegedly debited to the account.`,
        },
        {
          type: 'paragraph',
          text: `The present financial difficulty faced by our Client has arisen due to ${v.defermentReason}, which has affected her/his ability to service the financial obligation within the stipulated timelines. The delay/default, to the extent any, was neither wilful nor accompanied by any fraudulent or dishonest intention.`,
        },
        {
          type: 'paragraph',
          text: 'Any suggestion or allegation that our Client availed the facility by making a false representation, with dishonest intention, or with an intention to cheat or defraud your Client is specifically denied. The Notice does not identify any specific representation, concealment, act or omission attributable to our Client which could constitute such conduct.',
        },
        {
          type: 'paragraph',
          text: 'To the extent the Notice seeks to give a criminal colour to a dispute concerning repayment of a financial liability, the same is denied. Mere non-payment, delayed payment or inability to discharge a contractual financial obligation, in the absence of the necessary ingredients of a criminal offence, cannot by itself establish criminal liability. Our Client reserves all rights in respect of any false, baseless or unwarranted criminal allegations.',
        },
      ];

      if (v.includeCriminalSection) {
        blocks.push({
          type: 'paragraph',
          text: `The allegations made under Section ${v.bnsSection} of the Bharatiya Nyaya Sanhita, 2023 are denied. The Notice does not set out the specific factual circumstances or ingredients necessary to constitute the alleged offence. A mere reference to a penal provision, without establishing its essential ingredients through specific facts, does not create criminal liability.`,
        });
      }
      if (v.includeCheatingDenial) {
        blocks.push({
          type: 'paragraph',
          text: 'Our Client further disputes the applicability of any allegation concerning cheating, criminal breach of trust, dishonest misappropriation or any other penal offence, particularly where the underlying transaction arises from a contractual/financial arrangement. All such allegations are denied for want of specific factual and legal basis.',
        });
      }

      blocks.push(
        {
          type: 'paragraph',
          text: `The Notice calls upon our Client to pay Rs. ${v.claimedAmount}/-; however, the basis and computation of the said amount have not been sufficiently disclosed. You are therefore called upon to furnish a complete and duly reconciled statement of account, setting out the principal outstanding, interest, penal interest, late payment charges, fees, taxes, other charges, payments/credits received and the basis on which the amount presently claimed has been calculated.`,
        },
        {
          type: 'paragraph',
          text: 'You are further called upon to provide copies of the loan/credit-card/facility agreement, terms and conditions, sanction/approval documents, relevant account statements and any other contractual or supporting documents relied upon by your Client in support of the claim.',
        },
        {
          type: 'paragraph',
          text: 'Our Client reserves the right to examine and dispute the legality, contractual basis, computation and recoverability of any interest, penal charges, fees, collection charges or other amounts included in the alleged outstanding, upon receipt and examination of the complete records.',
        },
      );

      if (v.includeWillingToSettle) {
        blocks.push({
          type: 'paragraph',
          text: 'Without prejudice to the foregoing and without admitting the alleged liability or the amount claimed, our Client is willing to explore an amicable settlement/One-Time Settlement (OTS), considering her/his present financial circumstances. You are therefore requested to place a reasonable settlement proposal for consideration by our Client.',
        });
      }
      if (v.includePaymentProposal) {
        blocks.push({
          type: 'paragraph',
          text: 'Our Client is willing to consider payment in accordance with a mutually acceptable settlement arrangement, subject to reconciliation of the account and receipt of appropriate written settlement terms from your Client.',
        });
      }

      blocks.push({
        type: 'paragraph',
        text: 'Your Client, its employees, representatives, recovery agents, advocates and any person acting on its behalf are called upon to refrain from adopting any unlawful, coercive, threatening, intimidating or harassing measures for recovery of the alleged dues. Any communication or recovery process must remain within the bounds of applicable law and regulatory requirements.',
      });

      if (v.includeHarassmentClause) {
        blocks.push({
          type: 'paragraph',
          text: 'Our Client has also raised concerns regarding the conduct of persons acting or claiming to act on behalf of your Client. Any further communication or recovery attempt must be made through lawful and authorised channels and without intimidation, harassment, repeated calls, threats, public disclosure of the alleged dues or contact with persons not connected with the borrowing arrangement.',
        });
      }
      if (v.includeCibilClause) {
        blocks.push({
          type: 'paragraph',
          text: 'In relation to reporting of the account to CIBIL or any other Credit Information Company, our Client states that all information reported by your Client must be accurate, complete, duly verified and compliant with applicable law and regulatory requirements. Our Client reserves all rights and remedies in respect of any incorrect, incomplete, misleading or unauthorised reporting.',
        });
      }

      blocks.push(
        {
          type: 'paragraph',
          text: 'In view of the above, you are called upon to furnish the complete statement of account and relevant contractual/supporting documents within a reasonable period from receipt of this reply, so that the alleged claim may be properly examined and reconciled.',
        },
        {
          type: 'paragraph',
          text: 'Upon receipt of the aforesaid documents, our Client shall examine the same and, if required, communicate her/his further response or settlement proposal. Nothing contained herein shall be construed as an admission of liability, quantum, default, interest, charges or any other claim made in the Notice.',
        },
        {
          type: 'paragraph',
          text: 'Our Client reserves all rights, remedies, objections and contentions available under applicable law, including the right to take appropriate action in the event of any unlawful recovery practice, harassment, misrepresentation, inaccurate reporting or other violation of her/his legal rights. This reply is issued without prejudice to all rights and contentions of our Client in law and equity.',
        },
        {
          type: 'signOff',
          lines: ['Regards,', 'VC & ASSOCIATES', 'Advocates & Legal Consultants', `Counsel for ${v.clientName}`],
        },
      );

      return [{ pageTitle: 'Reply to Demand / Legal Notice', blocks }];
    },
  },

  /* ============================================================================
   * 8. Loan Recall Through  VC & Associates.docx (SOP Step 12)
   * ============================================================================ */
  {
    id: 'step12-loan-recall-reply',
    number: 8,
    filename: 'Loan Recall Through  VC & Associates.docx',
    shortLabel: '08 · Reply to Loan Recall Notice',
    title: 'Reply to Loan Recall Notice (VC & Associates)',
    sopStage: 'STEP_11_12',
    sopStageLabel: 'SOP Step 12 · Loan Recall Notice Reply & Abeyance Request',
    docCode: 'VCA/SOP-12/LOAN-RECALL',
    hasLetterhead: true,
    footerType: 'TWO_CITIES',
    fields: [
      { key: 'date', label: 'Reply Date', type: 'text' },
      { key: 'bankName', label: 'Name of Lender / Bank / NBFC', type: 'text' },
      { key: 'opposingCounsel', label: 'Name of Law Firm / Advocate (if applicable)', type: 'text' },
      { key: 'noticeDate', label: 'Loan Recall Notice Date', type: 'text' },
      { key: 'loanAccountNo', label: 'Loan Account Number', type: 'text' },
      { key: 'noticeRefNo', label: 'Notice Reference Number', type: 'text' },
      { key: 'clientName', label: 'Client Name', type: 'text' },
      { key: 'loanType', label: 'Nature of Loan Facility', type: 'text' },
      { key: 'defermentReason', label: 'Brief & Specific Reason for Repayment Difficulty', type: 'textarea', wide: true },
      { key: 'defermentDetails', label: 'Specific Circumstances Applicable to Client', type: 'textarea', wide: true },
      { key: 'useAmountDisputed', label: 'Use Clause: Outstanding Amount Is Disputed', type: 'checkbox' },
      { key: 'useDocumentsRequired', label: 'Use Clause: Loan Agreement & Documents Required', type: 'checkbox' },
      { key: 'useRecallDisputed', label: 'Use Clause: Premature Loan Recall / Acceleration Disputed', type: 'checkbox' },
      { key: 'useHarassmentIssue', label: 'Use Clause: Recovery Agent Harassment Issue Exists', type: 'checkbox' },
      { key: 'useCreditReporting', label: 'Use Clause: CIBIL / Credit Reporting Accuracy', type: 'checkbox' },
    ],
    getDefaultValues: (c) => ({
      date: todayDDMMYYYY(),
      bankName: c?.lender?.bank || '[NAME OF LENDER / BANK / NBFC]',
      opposingCounsel: 'Through the Authorized Representative / Legal Counsel',
      noticeDate: c?.loan?.npaDate ? fmtDate(c.loan.npaDate) : '[DATE]',
      loanAccountNo: c?.loan?.accountNo || '[ACCOUNT NUMBER]',
      noticeRefNo: c?.legal?.caseRef || 'REF/RECALL/2026/01',
      clientName: c?.client?.name || '[CLIENT NAME]',
      loanType: c?.loan?.type || '[nature of loan facility]',
      defermentReason: c?.sop?.defermentReason || 'medical expenses, loss of employment, and multiple financial commitments',
      defermentDetails: c?.sop?.defermentDetails || 'arising from acute medical and employment disruptions',
      useAmountDisputed: true,
      useDocumentsRequired: true,
      useRecallDisputed: true,
      useHarassmentIssue: true,
      useCreditReporting: true,
    }),
    buildPages: (v) => {
      const blocks = [
        { type: 'metaLine', text: `Date: ${v.date}` },
        {
          type: 'addressee',
          lines: ['To,', v.bankName, v.opposingCounsel],
        },
        {
          type: 'subject',
          text: `Subject: Reply to Loan Recall Notice dated ${v.noticeDate} - Loan Account No. ${v.loanAccountNo} & Ref. No. ${v.noticeRefNo}`,
        },
        { type: 'salutation', text: 'Sir/Madam,' },
        {
          type: 'paragraph',
          text: `We, VC & Associates, Advocates & Legal Consultants, represent our client, Mr./Ms. ${v.clientName}, the recipient of your Loan Recall Notice dated ${v.noticeDate} (“Notice”). Under instructions from and on behalf of our Client, we hereby submit the following reply:`,
        },
        {
          type: 'paragraph',
          text: 'At the outset, our Client denies the allegations, assertions, demands and contentions contained in the Notice to the extent the same are incorrect, unsupported, disputed or inconsistent with the facts and records. Nothing contained herein shall be construed as an admission except to the extent expressly stated.',
        },
        {
          type: 'paragraph',
          text: `Our Client acknowledges having availed the ${v.loanType} from your Client under the aforesaid loan account. However, the delay/default in repayment, to the extent any, was neither wilful nor intentional. The repayment difficulty arose due to ${v.defermentReason}, which materially affected our Client's repayment capacity.`,
        },
        {
          type: 'paragraph',
          text: `The circumstances referred to above (${v.defermentDetails}) were beyond our Client's reasonable control and resulted in a temporary financial strain. Our Client has not intended to evade, avoid, or permanently disregard the repayment obligation and continues to seek a lawful and practical resolution of the outstanding liability.`,
        },
        {
          type: 'paragraph',
          text: 'Our Client is making genuine efforts to improve her/his financial position and regularize the account. However, in view of the present financial circumstances, immediate payment of the entire amount demanded under the Notice within the stipulated period is not financially feasible.',
        },
        {
          type: 'paragraph',
          text: 'Without prejudice to the rights and contentions of our Client, she/he is willing to engage in constructive discussions with your Client for arriving at a mutually acceptable resolution. Depending upon the applicable circumstances, our Client may consider a revised repayment schedule, payment arrangement, regularisation plan, One-Time Settlement (OTS), or any other mutually workable arrangement proposed by your Client.',
        },
        {
          type: 'paragraph',
          text: 'You are therefore requested to consider the circumstances of our Client and provide a reasonable opportunity for resolution of the account instead of insisting upon immediate payment of the entire alleged outstanding amount. Any proposal may kindly be communicated in writing for consideration by our Client.',
        },
      ];

      if (v.useAmountDisputed) {
        blocks.push({
          type: 'paragraph',
          text: 'Our Client does not admit the outstanding amount stated in the Notice in its present form. You are called upon to furnish a complete and updated statement of account showing the principal outstanding, interest, penal interest, charges, fees, taxes, payments/credits received and the basis of computation of the amount presently claimed.',
        });
      }
      if (v.useDocumentsRequired) {
        blocks.push({
          type: 'paragraph',
          text: 'You are further called upon to provide copies of the relevant loan agreement, sanction/approval documents, applicable terms and conditions and other documents relied upon by your Client in support of the demand, so that the account and the alleged liability may be properly verified and reconciled.',
        });
      }
      if (v.useRecallDisputed) {
        blocks.push({
          type: 'paragraph',
          text: 'To the extent the Notice seeks premature recall of the loan facility or acceleration of the entire alleged outstanding amount, our Client reserves all rights to examine and dispute the contractual and legal basis thereof, including compliance with the terms of the loan agreement and applicable regulatory requirements.',
        });
      }
      if (v.useHarassmentIssue) {
        blocks.push({
          type: 'paragraph',
          text: 'Our Client calls upon your Client, its representatives, employees, recovery agents and any person acting on its behalf to refrain from adopting any unlawful, coercive, intimidating or harassing measures for recovery of the alleged dues. All recovery communications and actions must be undertaken strictly in accordance with applicable law and regulatory requirements.',
        });
      }
      if (v.useCreditReporting) {
        blocks.push({
          type: 'paragraph',
          text: 'Any reporting of the loan account to CIBIL or any other Credit Information Company must be accurate, complete, duly verified and in accordance with applicable law and regulatory requirements. Our Client reserves all rights and remedies in respect of any incorrect, inaccurate or misleading reporting.',
        });
      }

      blocks.push(
        {
          type: 'paragraph',
          text: 'In view of the aforesaid circumstances, you are requested to keep coercive recovery measures in abeyance and provide an opportunity for an amicable resolution of the account. Our Client remains willing to consider a reasonable proposal with a view to resolving the matter in a lawful and mutually acceptable manner.',
        },
        {
          type: 'paragraph',
          text: 'Nothing contained in this reply shall be construed as a waiver of any right, objection, defence or remedy available to our Client. Our Client reserves the right to raise all factual and legal objections upon receipt of the complete account records and documents relied upon by your Client. This reply is issued without prejudice to all rights and remedies available to our Client under law and equity.',
        },
        {
          type: 'signOff',
          lines: ['Regards,', 'VC & ASSOCIATES', 'Advocates & Legal Consultants', `Counsel for Mr./Ms. ${v.clientName}`],
        },
      );

      return [{ pageTitle: 'Reply to Loan Recall Notice', blocks }];
    },
  },

  /* ============================================================================
   * 9. objection to arbitration UNDER SECTION 21 .docx (SOP Step 12)
   * ============================================================================ */
  {
    id: 'step12-sec21-objection-numbered',
    number: 9,
    filename: 'objection to arbitration UNDER SECTION 21 .docx',
    shortLabel: '09 · Sec 21 Objection (Numbered)',
    title: 'Objection to Arbitration Under Section 21 — Numbered Clauses (VC & Associates)',
    sopStage: 'STEP_11_12',
    sopStageLabel: 'SOP Step 12 · Section 21 Arbitration Objection (Numbered Format)',
    docCode: 'VCA/SOP-12/SEC21-NUM',
    hasLetterhead: true,
    footerType: 'TWO_CITIES',
    fields: [
      { key: 'date', label: 'Date', type: 'text' },
      { key: 'arbitratorName', label: 'Name & Office of Sole Arbitrator', type: 'text' },
      { key: 'arbitratorEmail', label: 'Arbitrator Email ID', type: 'text' },
      { key: 'loanAccountNo', label: 'Loan Account No.', type: 'text' },
      { key: 'commencementLetterNo', label: 'Commencement Letter Reference No.', type: 'text' },
      { key: 'clientName', label: 'Name of the Client', type: 'text' },
      { key: 'bankName', label: 'Claimant Bank / NBFC Name', type: 'text' },
      { key: 'hardshipClauseText', label: 'Clause 3 Financial Hardship Explanation', type: 'textarea', wide: true },
      { key: 'arbitrationCentre', label: 'Arbitration Centre / Institution', type: 'text' },
      { key: 'initiationDate', label: 'Date Proceedings Initiated with Arbitration Centre', type: 'text' },
    ],
    getDefaultValues: (c) => ({
      date: todayDDMMYYYY(),
      arbitratorName: 'The Ld. Sole Arbitrator, Arbitration Tribunal',
      arbitratorEmail: 'arbitrator@odrportal.in',
      loanAccountNo: c?.loan?.accountNo || '()',
      commencementLetterNo: c?.legal?.forumCaseNo || 'ARB/SEC21/2026/104',
      clientName: c?.client?.name || '(NAME OF THE CLIENT)',
      bankName: c?.lender?.bank || '(bank name)',
      hardshipClauseText:
        'Our client has been facing severe financial hardship as his family member is facing serious medical issues. Simultaneously, he has been burdened with multiple existing EMI obligations, resulting in acute financial stress and an inability to maintain timely repayments.',
      arbitrationCentre: 'Jupitice / Presolv360 / Institutional Arbitration Centre',
      initiationDate: c?.loan?.npaDate ? fmtDate(c.loan.npaDate) : '(DATE)',
    }),
    buildPages: (v) => [
      {
        pageTitle: 'Section 21 Arbitration Objection (Numbered Clauses)',
        blocks: [
          { type: 'metaLine', text: `Date: ${v.date}` },
          {
            type: 'addressee',
            lines: ['To,', v.arbitratorName, `Email: ${v.arbitratorEmail}`],
          },
          {
            type: 'subject',
            text: `Subject: Reply to Notice of Commencement of Arbitral Proceedings and Notice under Section 21 of the Arbitration and Conciliation Act, 1996 in respect of Loan Account No. (${v.loanAccountNo})`,
          },
          {
            type: 'referenceBlock',
            items: [{ label: 'Reference: Commencement Letter No.', value: `(${v.commencementLetterNo})` }],
          },
          { type: 'salutation', text: 'Sir/Madam,' },
          {
            type: 'numberedList',
            items: [
              `We, VC Associates, Advocates & Consultants, represent our client ${v.clientName}, under his instructions and authority, and hereby submit the following reply to the Notice of Commencement of Arbitral Proceedings and Notice under Section 21 of the Arbitration and Conciliation Act, 1996 issued in respect of Loan Account No. (${v.loanAccountNo}). This reply is issued without prejudice to all rights and remedies available to our client under law.`,
              `At the outset, our client denies all allegations, averments and contentions contained in the notice and claim of ${v.bankName} except those specifically admitted herein. Any statement not expressly admitted shall be deemed denied.`,
              `It is admitted that our client had availed the loan facility referred to in your notice. However, the delay in repayment has neither been willful nor intentional. ${v.hardshipClauseText} The default is temporary and bona-fide.`,
              'Our client has always been willing to regularise the loan account and intends to honour his repayment obligations upon improvement of his financial circumstances.',
              `Without prejudice, our client objects to the commencement and continuation of the arbitral proceedings without proper and effective notice and opportunity to participate. Our client did not assert the consent to appoint the sole arbitrator. The notice states that the Claimant initiated proceedings with ${v.arbitrationCentre} on ${v.initiationDate} and that the undersigned Sole Arbitrator was appointed thereafter. Our client reserves all rights and objections under the Arbitration and Conciliation Act, 1996, including objections relating to proper invocation of arbitration under Section 21 and the manner of appointment of the Arbitral Tribunal.`,
              'Considering the genuine financial hardship presently faced by our client and the burden of multiple EMI liabilities, the stipulated period is unreasonable. Our client requests reasonable time of at least 30 days and consideration of a structured repayment plan.',
              'Without prejudice, our client objects to any unilateral invocation of arbitration and unilateral appointment of an arbitrator. Our client reserves all rights available under the Arbitration and Conciliation Act, 1996.',
              'Our client further calls upon your client, recovery agents and authorised representatives to refrain from coercive or unlawful recovery practices. Any illegal recovery measures shall be dealt with in accordance with law.',
              'Our client requests certified copies of the executed loan agreement, complete statement of account, detailed breakup of principal, interest, penal charges and copies of prior notices allegedly issued.',
              'Our client reserves all legal rights and remedies. Nothing contained herein shall be construed as an admission of liability beyond what is legally due after reconciliation of accounts.',
            ],
          },
          {
            type: 'paragraph',
            text: 'This reply is issued without prejudice to all rights and remedies available to our clients under law. Kindly treat this as a formal response to your Legal Notice for Recall of Loan and Notice under section 21 of the Arbitration and Conciliation Act, 1996.',
          },
          {
            type: 'signOff',
            lines: ['Regards,', 'VC & Associates', 'Advocates & Consultants'],
          },
        ],
      },
    ],
  },

  /* ============================================================================
   * 10. objection to arbitration UNDER SECTION 21 Through VC & Associates.docx (SOP Step 12)
   * ============================================================================ */
  {
    id: 'step12-sec21-objection-custom',
    number: 10,
    filename: 'objection to arbitration UNDER SECTION 21 Through VC & Associates.docx',
    shortLabel: '10 · Sec 21 Objection (Custom)',
    title: 'Objection to Arbitration Under Section 21 — Custom Hardship Narrative (VC & Associates)',
    sopStage: 'STEP_11_12',
    sopStageLabel: 'SOP Step 12 · Section 21 Arbitration Objection (Custom Hardship)',
    docCode: 'VCA/SOP-12/SEC21-VCA',
    hasLetterhead: true,
    footerType: 'TWO_CITIES',
    fields: [
      { key: 'date', label: 'Date', type: 'text' },
      { key: 'arbitratorName', label: 'Name & Office of Sole Arbitrator', type: 'text' },
      { key: 'arbitratorEmail', label: 'Arbitrator Email ID', type: 'text' },
      { key: 'loanAccountNo', label: 'Loan Account No.', type: 'text' },
      { key: 'commencementLetterNo', label: 'Commencement Letter Reference No.', type: 'text' },
      { key: 'clientName', label: 'Name of the Client', type: 'text' },
      { key: 'bankName', label: 'Claimant Bank / NBFC Name', type: 'text' },
      { key: 'defermentReason', label: 'Specific & Applicable Reasons for Client Financial Hardship', type: 'textarea', wide: true },
      { key: 'arbitrationCentre', label: 'Arbitration Centre / Institution', type: 'text' },
      { key: 'initiationDate', label: 'Date Proceedings Initiated with Arbitration Centre', type: 'text' },
    ],
    getDefaultValues: (c) => ({
      date: todayDDMMYYYY(),
      arbitratorName: 'The Ld. Sole Arbitrator, Arbitration Tribunal',
      arbitratorEmail: 'arbitrator@odrportal.in',
      loanAccountNo: c?.loan?.accountNo || '()',
      commencementLetterNo: c?.legal?.forumCaseNo || 'ARB/SEC21/2026/105',
      clientName: c?.client?.name || '(NAME OF THE CLIENT)',
      bankName: c?.lender?.bank || '(bank name)',
      defermentReason:
        c?.sop?.defermentReason
          ? `Our Client has been experiencing severe financial difficulty due to ${c.sop.defermentReason}.`
          : 'Our Client has been experiencing severe financial hardship due to unforeseen medical expenses, reduction in income, and multiple existing EMI obligations.',
      arbitrationCentre: 'Jupitice / Presolv360 / Institutional Arbitration Centre',
      initiationDate: c?.loan?.npaDate ? fmtDate(c.loan.npaDate) : '(DATE)',
    }),
    buildPages: (v) => [
      {
        pageTitle: 'Section 21 Arbitration Objection (Through VC & Associates)',
        blocks: [
          { type: 'metaLine', text: `Date: ${v.date}` },
          {
            type: 'addressee',
            lines: ['To,', v.arbitratorName, `Email: ${v.arbitratorEmail}`],
          },
          {
            type: 'subject',
            text: `Subject: Reply to Notice of Commencement of Arbitral Proceedings and Notice under Section 21 of the Arbitration and Conciliation Act, 1996 in respect of Loan Account No. (${v.loanAccountNo})`,
          },
          {
            type: 'referenceBlock',
            items: [{ label: 'Reference: Commencement Letter No.', value: `(${v.commencementLetterNo})` }],
          },
          { type: 'salutation', text: 'Sir/Madam,' },
          {
            type: 'paragraph',
            text: `We, VC Associates, Advocates & Consultants, represent our client ${v.clientName}, under his instructions and authority, and hereby submit the following reply to the Notice of Commencement of Arbitral Proceedings and Notice under Section 21 of the Arbitration and Conciliation Act, 1996 issued in respect of Loan Account No. (${v.loanAccountNo}). This reply is issued without prejudice to all rights and remedies available to our client under law.`,
          },
          {
            type: 'paragraph',
            text: `At the outset, our client denies all allegations, averments and contentions contained in the notice and claim of ${v.bankName} except those specifically admitted herein. Any statement not expressly admitted shall be deemed denied.`,
          },
          {
            type: 'paragraph',
            text: `It is admitted that our Client had availed the loan facility referred to in your notice. However, the delay in repayment has neither been willful nor intentional. ${v.defermentReason} The circumstances have resulted in acute financial stress and an inability to maintain timely repayments. The default is temporary and bona fide.`,
          },
          {
            type: 'paragraph',
            text: 'Our client has always been willing to regularise the loan account and intends to honour his repayment obligations upon improvement of his financial circumstances.',
          },
          {
            type: 'paragraph',
            text: `Without prejudice, our client objects to the commencement and continuation of the arbitral proceedings without proper and effective notice and opportunity to participate. Our client did not assert the consent to appoint the sole arbitrator. The notice states that the Claimant initiated proceedings with ${v.arbitrationCentre} on ${v.initiationDate} and that the undersigned Sole Arbitrator was appointed thereafter. Our client reserves all rights and objections under the Arbitration and Conciliation Act, 1996, including objections relating to proper invocation of arbitration under Section 21 and the manner of appointment of the Arbitral Tribunal.`,
          },
          {
            type: 'paragraph',
            text: 'Considering the genuine financial hardship presently faced by our client and the burden of multiple EMI liabilities, the stipulated period is unreasonable. Our client requests reasonable time of at least 30 days and consideration of a structured repayment plan.',
          },
          {
            type: 'paragraph',
            text: 'Without prejudice, our client objects to any unilateral invocation of arbitration and unilateral appointment of an arbitrator. Our client reserves all rights available under the Arbitration and Conciliation Act, 1996.',
          },
          {
            type: 'paragraph',
            text: 'Our client further calls upon your client, recovery agents and authorised representatives to refrain from coercive or unlawful recovery practices. Any illegal recovery measures shall be dealt with in accordance with law.',
          },
          {
            type: 'paragraph',
            text: 'Our client requests certified copies of the executed loan agreement, complete statement of account, detailed breakup of principal, interest, penal charges and copies of prior notices allegedly issued.',
          },
          {
            type: 'paragraph',
            text: 'Our client reserves all legal rights and remedies. Nothing contained herein shall be construed as an admission of liability beyond what is legally due after reconciliation of accounts.',
          },
          {
            type: 'paragraph',
            text: 'This reply is issued without prejudice to all rights and remedies available to our clients under law. Kindly treat this as a formal response to your Legal Notice for Recall of Loan and Notice under section 21 of the Arbitration and Conciliation Act, 1996.',
          },
          {
            type: 'signOff',
            lines: ['Regards,', 'VC & Associates', 'Advocates & Consultants'],
          },
        ],
      },
    ],
  },

  /* ============================================================================
   * 11. ODR VIOLATION NOTICE .docx (SOP Step 12)
   * ============================================================================ */
  {
    id: 'step12-odr-violation-notice',
    number: 11,
    filename: 'ODR VIOLATION NOTICE .docx',
    shortLabel: '11 · ODR Violation Notice',
    title: 'ODR Platform Procedural Irregularities & Interim Order Violation Notice',
    sopStage: 'STEP_11_12',
    sopStageLabel: 'SOP Step 12 · Ex-Parte Interim Order / ODR Violation Complaint',
    docCode: 'VCA/SOP-12/ODR-VIOLATION',
    hasLetterhead: true,
    footerType: 'GURUGRAM_ONLY',
    fields: [
      { key: 'date', label: 'Date', type: 'text' },
      { key: 'recipientAddressee', label: 'To (ODR Platform / Registrar / Claimant)', type: 'text', wide: true },
      { key: 'matterTitle', label: 'Arbitration Matter Title', type: 'text', wide: true },
      { key: 'clientName', label: 'Client / Respondent Full Name', type: 'text' },
      { key: 'odrPlatform', label: 'ODR Platform Name', type: 'text' },
      { key: 'odrCaseNo', label: 'ODR Arbitration Case No.', type: 'text' },
      { key: 'agreementNo', label: 'Loan Agreement No.', type: 'text' },
      { key: 'loanAccountNo', label: 'Loan Account No.', type: 'text' },
      { key: 'checkConcern1', label: 'Include Concern 1: Non-provision of proper access to ODR proceedings', type: 'checkbox' },
      { key: 'checkConcern2', label: 'Include Concern 2: Inadequate notice & insufficient time to access platform', type: 'checkbox' },
      { key: 'checkConcern3', label: 'Include Concern 3: Appointment of Arbitrator without Respondent consent', type: 'checkbox' },
      { key: 'checkConcern4', label: 'Include Concern 4: Passing of interim order despite inability to access', type: 'checkbox' },
      { key: 'additionalSituation', label: 'Additional Situation Specifics (Optional)', type: 'textarea', wide: true },
    ],
    getDefaultValues: (c) => ({
      date: todayDDMMYYYY(),
      recipientAddressee:
        'The Grievance Redressal Officer / Registrar, Jupitice ODR Platform & The Sole Arbitrator / Concerned Claimant',
      matterTitle: `${c?.lender?.bank || 'Claimant Financial Institution'} vs. ${c?.client?.name || 'Respondent'}`,
      clientName: c?.client?.name || '____________',
      odrPlatform: 'Jupitice',
      odrCaseNo: c?.legal?.forumCaseNo || 'JUP/ODR/ARB/2026/089',
      agreementNo: c?.legal?.caseRef || 'AGR-2026-0142',
      loanAccountNo: c?.loan?.accountNo || '________________',
      checkConcern1: true,
      checkConcern2: true,
      checkConcern3: true,
      checkConcern4: true,
      additionalSituation: '',
    }),
    buildPages: (v) => {
      const blocks = [
        { type: 'metaLine', text: `Date: ${v.date}` },
        {
          type: 'addressee',
          lines: ['To,', v.recipientAddressee],
        },
        {
          type: 'subject',
          text: `Subject: Complaint regarding procedural irregularities and denial of opportunity to participate in arbitration proceedings in the matter of ${v.matterTitle}`,
        },
        { type: 'salutation', text: 'Sir/Madam,' },
        {
          type: 'paragraph',
          text: `We, VC & ASSOCIATES, Advocates & Consultants, are representing our client Mr./Ms. ${v.clientName}, and we are writing to formally raise serious concerns regarding the conduct of the online arbitration proceedings conducted through the ${v.odrPlatform} ODR platform in the matter titled ${v.matterTitle} bearing Case No. – ${v.odrCaseNo}, Agreement No. – ${v.agreementNo} and Loan Account No. – ${v.loanAccountNo}.`,
        },
        {
          type: 'paragraph',
          text: 'The proceedings and the subsequent interim order raise serious questions regarding proper notice, accessibility of the ODR platform, appointment of the Arbitrator, and the opportunity provided to the Respondent to effectively participate in the proceedings. Our concerns are set out below:',
        },
      ];

      if (v.checkConcern1) {
        blocks.push(
          { type: 'sectionHeading', text: '1. Non-provision of proper access to the ODR proceedings' },
          {
            type: 'paragraph',
            text: `The Respondent was not provided with a proper and functional link for participating in the arbitration proceedings. We were merely provided with a link to access/login to the ${v.odrPlatform} platform. Further, the said communication link was provided only one day prior to the scheduled date of the proceedings. No proper meeting link, hearing link, login credentials, user ID, password, or other necessary access details were provided to enable the Respondent to participate in the proceedings. As a result, the Respondent was unable to properly log into and access the relevant arbitration proceedings. An ODR process must ensure that both parties have meaningful and effective access to the platform and proceedings. Providing incomplete access information at such short notice effectively deprives a party of the opportunity to participate and present its case.`,
          },
        );
      }

      if (v.checkConcern2) {
        blocks.push(
          { type: 'sectionHeading', text: '2. Inadequate notice and insufficient time to access the platform' },
          {
            type: 'paragraph',
            text: `The Respondent was provided with access-related information only one day before the scheduled proceedings. We request ${v.odrPlatform} to clarify the applicable procedure and policy regarding:`,
          },
          {
            type: 'bulletList',
            items: [
              'The minimum notice period required before an online hearing;',
              'The timeline within which login credentials and access details are required to be provided to the parties;',
              `The procedure followed by ${v.odrPlatform} to ensure that both parties are able to successfully access and participate in an ODR proceeding; and`,
              'Whether the platform has any standard procedure requiring advance communication of hearing links, credentials, and other necessary information.',
            ],
          },
          {
            type: 'paragraph',
            text: 'We further request clarification as to why adequate access details and sufficient time were not provided to the Respondent in the present matter.',
          },
        );
      }

      if (v.checkConcern3) {
        blocks.push(
          { type: 'sectionHeading', text: "3. Appointment of the Arbitrator without seeking the Respondent's approval or consent" },
          {
            type: 'paragraph',
            text: "A further serious concern relates to the appointment of the Arbitrator. The Respondent was merely informed about the appointment of the Arbitrator. However, the Respondent's acceptance, approval, consent or response regarding the appointment was not obtained. We therefore request clarification regarding:",
          },
          {
            type: 'bulletList',
            items: [
              'The basis and procedure under which the Arbitrator was appointed;',
              'The arbitration agreement or contractual clause relied upon for such appointment;',
              'Whether the appointment was made unilaterally by one party;',
              'Whether the Respondent was given an opportunity to raise objections regarding the proposed Arbitrator;',
              'Whether any consent, acceptance, or deemed acceptance of the Respondent was recorded by the platform.',
            ],
          },
          {
            type: 'paragraph',
            text: 'The Respondent specifically disputes having given any express approval or acceptance to the appointment of the Arbitrator.',
          },
        );
      }

      if (v.checkConcern4) {
        blocks.push(
          { type: 'sectionHeading', text: '4. Passing of the interim order despite the Respondent being unable to access the proceedings' },
          {
            type: 'paragraph',
            text: 'The Respondent was unable to successfully access and participate in the ODR proceedings due to the issues relating to the login and access mechanism described above. Despite this, an interim order appears to have been passed in the matter. We therefore seek clarification regarding the basis on which the interim order was passed, particularly when the Respondent was unable to log into the platform and effectively participate in the proceedings. We respectfully submit that before passing any order affecting the rights and interests of a party, it is essential to ensure that the concerned party has received proper notice and has been given a genuine and effective opportunity to participate and present its case.',
          },
        );
      }

      if (v.additionalSituation && v.additionalSituation.trim()) {
        blocks.push({ type: 'paragraph', text: v.additionalSituation.trim() });
      }

      blocks.push(
        {
          type: 'paragraph',
          text: `Accordingly, we request ${v.odrPlatform} to provide the complete record and details relating to:`,
        },
        {
          type: 'numberedList',
          items: [
            'The notices issued to the Respondent;',
            'The date and time at which each notice was sent;',
            'The access links and login credentials provided to the Respondent;',
            'The delivery and communication records maintained by the platform;',
            'The procedure followed for the appointment of the Arbitrator;',
            'The arbitration agreement and/or clause relied upon for the appointment;',
            'The details of any consent or acceptance allegedly provided by the Respondent;',
            'The hearing records and logs showing whether the Respondent was able to access or join the proceedings;',
            'The basis on which the Arbitrator proceeded with the matter in the absence of the Respondent; and',
            'The complete basis, application, pleadings, documents, and proceedings pursuant to which the interim order was passed.',
          ],
        },
        {
          type: 'paragraph',
          text: "5. It is further requested that no adverse or coercive order be acted upon against the Respondent until the Respondent is supplied with the relevant records and afforded a genuine and effective opportunity to participate, without prejudice to the Arbitrator's powers under the applicable law. The Respondent reserves all objections as to jurisdiction, constitution of the tribunal, service of notice, maintainability, procedure, validity of the arbitration agreement, and the legality of any order already passed.",
        },
        { type: 'sectionHeading', text: 'Principles of Natural Justice' },
        {
          type: 'bulletList',
          items: [
            'Section 18 of the Arbitration and Conciliation Act, 1996: Requires equal treatment of the parties and that each party be given a full opportunity to present its case.',
            'Section 19: Permits the parties to agree upon the procedure and subject to the Act, permits the arbitral tribunal to conduct proceedings in an appropriate manner.',
            'Sections 20 and 21: Deal with the place of Arbitration and the commencement of Arbitral proceedings.',
            'Sections 23 and 24: Concern pleadings and hearings. In particular, the hearing mechanism must enable both the parties to present their respective cases. An online hearing cannot be treated as effective where a party is unable because of deficiencies in access or authentication to enter the proceeding.',
          ],
        },
        { type: 'sectionHeading', text: 'Reliefs Requested' },
        {
          type: 'paragraph',
          text: `In view of the above circumstances, we request ${v.odrPlatform} to urgently:`,
        },
        {
          type: 'numberedList',
          items: [
            'Conduct an internal review of the manner in which the ODR proceedings were conducted;',
            'Provide the complete audit trail and communication records relating to the matter;',
            'Clarify the basis and procedure for the appointment of the Arbitrator;',
            'Clarify why adequate access credentials and sufficient notice were not provided to the Respondent;',
            'Examine whether the Respondent was provided a genuine and effective opportunity to participate in the proceedings;',
            "Provide complete technical logs relating to the Respondent's attempted access/login to the platform;",
            'Clarify the basis on which the interim order was passed despite the Respondent being unable to access the proceedings; and',
            'Take appropriate steps in accordance with the applicable law, platform procedure, and principles of natural justice.',
          ],
        },
        {
          type: 'paragraph',
          text: `This complaint is being made without prejudice to all the legal rights, remedies, objections, and contentions available to Mr./Ms. ${v.clientName}, including objections concerning the arbitral proceedings, appointment of the Arbitrator, service of notice, jurisdiction, and the validity and legality of any order passed during the proceedings. We request an urgent response along with the complete relevant records and audit trail.`,
        },
        {
          type: 'signOff',
          lines: ['Regards,', 'VC & ASSOCIATES', 'ADVOCATES & CONSULTANTS'],
        },
      );

      return [{ pageTitle: 'ODR Procedural Violation Notice', blocks }];
    },
  },

  /* ============================================================================
   * 12. template for unauthorized payments .docx (SOP Step 12)
   * ============================================================================ */
  {
    id: 'step12-unauthorized-payments',
    number: 12,
    filename: 'template for unauthorized payments .docx',
    shortLabel: '12 · Unauthorized EMI Payments',
    title: 'Notice Regarding Irregular / Unauthorized EMI Payment Transactions',
    sopStage: 'STEP_11_12',
    sopStageLabel: 'SOP Step 12 · Unauthorized EMI Credit / Agent Payment Inquiry',
    docCode: 'VCA/SOP-12/UNAUTH-EMI',
    hasLetterhead: true,
    footerType: 'TWO_CITIES',
    fields: [
      { key: 'date', label: 'Date', type: 'text' },
      { key: 'recipientOfficer', label: 'Recipient Designation', type: 'text', wide: true },
      { key: 'bankName', label: 'Name of Bank / NBFC / Financial Institution', type: 'text', wide: true },
      { key: 'loanAccountNo', label: 'Loan Account Number', type: 'text' },
      { key: 'transactionRef', label: 'Transaction Date(s) / Payment Reference Number(s)', type: 'text', wide: true },
      { key: 'clientName', label: 'Full Name of Client', type: 'text' },
    ],
    getDefaultValues: (c) => ({
      date: todayDDMMYYYY(),
      recipientOfficer: 'The Authorized Signatory / Grievance Redressal Officer / Nodal Officer',
      bankName: c?.lender?.bank || '[NAME OF BANK / NBFC / FINANCIAL INSTITUTION]',
      loanAccountNo: c?.loan?.accountNo || '[LOAN ACCOUNT NUMBER]',
      transactionRef: 'Unauthorised EMI Credit Entry Reflected in Loan Statement (Screenshots Enclosed)',
      clientName: c?.client?.name || '[FULL NAME OF CLIENT]',
    }),
    buildPages: (v) => [
      {
        pageTitle: 'Notice Regarding Irregular / Unauthorized EMI Payment Transactions',
        blocks: [
          { type: 'metaLine', text: `Date: ${v.date}\nBy Email` },
          {
            type: 'addressee',
            lines: ['To:', v.recipientOfficer, v.bankName],
          },
          {
            type: 'subject',
            text: `Subject: Regarding irregular/unauthorized EMI payment transactions pertaining to Loan Account ${v.loanAccountNo}`,
          },
          {
            type: 'referenceBlock',
            items: [{ label: 'Reference', value: v.transactionRef }],
          },
          {
            type: 'numberedList',
            items: [
              `That VC & Associates, Advocates, are acting for and on behalf of ${v.clientName}, our client, in connection with the above-mentioned loan account bearing Loan Account No. ${v.loanAccountNo}, maintained with ${v.bankName}. Under instructions from and on behalf of our Client, we hereby address the present notice to you in relation to certain discrepancies concerning the EMI payment transactions reflected in the aforesaid loan account.`,
              'That our Client has not made any payment towards the EMI(s) in question during the relevant period. Our Client has neither personally effected the said payment(s) nor authorized, instructed, or permitted any third party to make such payment(s) on her/his behalf.',
              'That, however, upon verification of the loan account and the relevant transaction details, it has come to the knowledge of our Client that certain EMI amount(s) have been paid/credited towards the aforesaid loan account, despite the fact that the said payment(s) were not made by our Client. Our Client categorically denies having undertaken, authorized, or consented to the aforesaid transactions.',
              `That our Client has reason to believe that the aforesaid EMI payment(s) may have been made or facilitated by a person associated with your Bank/Company, including but not limited to any agent, representative, employee, recovery agent, or other person acting on behalf of or in connection with ${v.bankName}. The circumstances surrounding the said transactions therefore warrant an immediate and detailed inquiry on your part.`,
              'That, for your ready reference and verification, we have enclosed herewith screenshots/documents evidencing the aforesaid EMI payment transaction(s), along with a copy/screenshot of the message received by our Client in relation to the said payment(s), wherever applicable. The said documents are being furnished to enable you to verify the transaction particulars and ascertain the source and person responsible for initiating or facilitating the payment(s). You are hereby called upon to duly examine the enclosed documents and take the same into consideration while conducting your inquiry.',
              'That in view of the above circumstances, you are hereby called upon to conduct a thorough inquiry and investigation into the aforesaid EMI transactions, including verification of the date and time of each transaction, mode and source of payment, transaction/reference number, account or instrument from which the payment was made, and the identity and particulars of the person who initiated, made, or facilitated the said payment(s).',
              'That you are further called upon to furnish our Client with complete details and supporting records pertaining to the aforesaid EMI transaction(s), including the relevant payment records and such other documents as may be necessary to establish the actual source and origin of the payment(s).',
              'That our Client further calls upon you to ensure that no adverse inference, liability, penal charge, default classification, adverse credit reporting, or any other adverse consequence is imposed upon or attributed to our Client in respect of the aforesaid transaction(s), particularly when our Client has neither made nor authorized the said payment(s).',
              'That you are hereby called upon to take appropriate corrective measures upon completion of the inquiry and to communicate the outcome of the investigation to our Client in writing.',
              'That in the event of your failure to properly investigate the aforesaid transactions, provide the requisite clarification and records, or ensure that our Client is not prejudiced on account of transactions not undertaken or authorized by her/him, our Client shall be constrained to avail such remedies as may be available to her/him under law before the appropriate forum/authority, at your entire risk as to costs and consequences.',
            ],
          },
          {
            type: 'signOff',
            lines: ['Yours sincerely,', 'Regards,', 'VC and Associates,', `Counsel for ${v.clientName}`],
          },
        ],
      },
    ],
  },

  /* ============================================================================
   * 13. detailed settlement proposal template.docx (SOP Step 12)
   * ============================================================================ */
  {
    id: 'step12-detailed-settlement-proposal',
    number: 13,
    filename: 'detailed settlement proposal template.docx',
    shortLabel: '13 · Detailed Settlement Proposal',
    title: 'Detailed Bona-Fide Settlement Proposal (VC & Associates)',
    sopStage: 'STEP_11_12',
    sopStageLabel: 'SOP Step 12 · Formal OTS / Amicable Settlement Proposal',
    docCode: 'VCA/SOP-12/OTS-PROPOSAL',
    hasLetterhead: true,
    footerType: 'GURUGRAM_ONLY',
    fields: [
      { key: 'date', label: 'Date', type: 'text' },
      { key: 'bankName', label: 'Name of Bank / NBFC', type: 'text' },
      { key: 'bankAddress', label: 'Bank / Settlement Dept. Address', type: 'text' },
      { key: 'bankEmail', label: 'Bank Email ID', type: 'text' },
      { key: 'clientName', label: 'Borrower / Client Name', type: 'text' },
      { key: 'loanAccountNo', label: 'Loan Account No.', type: 'text' },
      { key: 'loanType', label: 'Loan Type', type: 'text' },
      { key: 'sanctionedAmount', label: 'Sanctioned Amount (₹)', type: 'text' },
      { key: 'outstandingAmount', label: 'Outstanding Amount as per Lender (₹)', type: 'text' },
      { key: 'defaultDate', label: 'Date of Default (if applicable)', type: 'text' },
      { key: 'officeAddress', label: 'VC & Associates Office Address', type: 'text', wide: true },
      { key: 'defermentReason', label: 'Reason for Non-Payment / Financial Hardship (Clause 2)', type: 'textarea', wide: true },
      { key: 'chkLossOfJob', label: 'Hardship: Loss of employment / source of income', type: 'checkbox' },
      { key: 'chkSalaryReduction', label: 'Hardship: Reduction in salary/income', type: 'checkbox' },
      { key: 'chkBusinessLoss', label: 'Hardship: Business loss / business disruption', type: 'checkbox' },
      { key: 'chkMultipleEmi', label: 'Hardship: Multiple EMI and loan obligations', type: 'checkbox' },
      { key: 'chkExcessiveDebt', label: 'Hardship: Excessive debt burden', type: 'checkbox' },
      { key: 'chkMedical', label: 'Hardship: Medical/health-related expenditure', type: 'checkbox' },
      { key: 'chkFamilyEmergency', label: 'Hardship: Family emergency / financial responsibility', type: 'checkbox' },
      { key: 'chkUnexpected', label: 'Hardship: Unexpected financial obligations', type: 'checkbox' },
      { key: 'chkCashFlow', label: 'Hardship: Temporary cash-flow difficulties', type: 'checkbox' },
      { key: 'chkOther', label: 'Hardship: Other', type: 'checkbox' },
      { key: 'otherHardshipText', label: 'Other Hardship Specification', type: 'text' },
      { key: 'proposedSettlementAmount', label: 'Proposed Settlement Amount (₹)', type: 'text' },
      { key: 'proposedSettlementWords', label: 'Proposed Settlement Amount in Words (Rupees ... only)', type: 'text', wide: true },
      { key: 'repName', label: 'Clause 9 Authorised Representative Name', type: 'text' },
      { key: 'repDesignation', label: 'Designation', type: 'text' },
      { key: 'repMobile', label: 'Mobile Number', type: 'text' },
      { key: 'repEmail', label: 'Email ID', type: 'text' },
    ],
    getDefaultValues: (c, adv) => ({
      date: todayDDMMYYYY(),
      bankName: c?.lender?.bank || '[NAME OF BANK / NBFC]',
      bankAddress: c?.lender?.branch || '[Address]',
      bankEmail: 'settlements@bank.in',
      clientName: c?.client?.name || '[CLIENT NAME]',
      loanAccountNo: c?.loan?.accountNo || '__________',
      loanType: c?.loan?.type || '__________',
      sanctionedAmount: c?.loan?.principal ? inr(c.loan.principal) : '₹__________',
      outstandingAmount: c?.loan?.outstanding ? inr(c.loan.outstanding) : '₹__________',
      defaultDate: c?.loan?.npaDate ? fmtDate(c.loan.npaDate) : '__________',
      officeAddress: VCA_DEFAULT_OFFICE_GURUGRAM,
      defermentReason: c?.sop?.defermentReason || 'Severe financial hardship and temporary cash-flow disruption',
      chkLossOfJob: false,
      chkSalaryReduction: true,
      chkBusinessLoss: false,
      chkMultipleEmi: true,
      chkExcessiveDebt: false,
      chkMedical: true,
      chkFamilyEmergency: false,
      chkUnexpected: false,
      chkCashFlow: true,
      chkOther: false,
      otherHardshipText: '',
      proposedSettlementAmount: c?.ots?.amount ? inr(c.ots.amount) : '₹__________',
      proposedSettlementWords: c?.ots?.amount ? numberToIndianWords(c.ots.amount) : '__________________________________________',
      repName: adv?.name || 'Nischal / Adv. Vipin Choudhary',
      repDesignation: 'Settlement Officer / Senior Legal Counsel',
      repMobile: '+91 90356 73295',
      repEmail: 'legal_team@vcassociates.legal | vipin@vcassociates.legal',
    }),
    buildPages: (v) => [
      {
        pageTitle: 'Page 1 · Detailed Bona-Fide Settlement Proposal (Clauses 1–5)',
        blocks: [
          { type: 'metaLine', text: `Date: ${v.date}` },
          {
            type: 'addressee',
            lines: [
              'To,',
              'The Authorised Officer / Settlement Department / Nodal Officer',
              v.bankName,
              v.bankAddress,
              v.bankEmail,
            ],
          },
          {
            type: 'subject',
            text: `Subject: Settlement Proposal for Loan Account No. ${v.loanAccountNo} on behalf of our Client – ${v.clientName}`,
          },
          {
            type: 'referenceBlock',
            title: 'Reference:',
            items: [
              { label: 'Borrower/Client Name', value: v.clientName },
              { label: 'Loan Account No.', value: v.loanAccountNo },
              { label: 'Loan Type', value: v.loanType },
              { label: 'Sanctioned Amount', value: v.sanctionedAmount },
              { label: 'Outstanding Amount as per lender', value: v.outstandingAmount },
              { label: 'Date of Default, if applicable', value: v.defaultDate },
            ],
          },
          { type: 'salutation', text: 'Dear Sir/Madam,' },
          {
            type: 'paragraph',
            text: `We, VC & ASSOCIATES, Advocates and consultants, having our office at ${v.officeAddress}, are acting on behalf of our client, Mr./Ms. ${v.clientName}, pursuant to the authority/consent provided by the client, in relation to the above-mentioned loan account.`,
          },
          {
            type: 'paragraph',
            text: 'Through this communication, we wish to place before the Bank/NBFC a bona-fide settlement proposal with the objective of resolving the outstanding loan account amicably and bringing the financial relationship to a mutually acceptable conclusion.',
          },
          { type: 'sectionHeading', text: '1. Background of the Account' },
          {
            type: 'paragraph',
            text: "Our client had availed the aforesaid loan facility from your institution and, due to circumstances affecting the client’s financial capacity, has been unable to maintain the repayment schedule and has consequently fallen into arrears/default. The present financial circumstances of the client have made it difficult to service the outstanding obligation in accordance with the original repayment schedule.",
          },
          { type: 'sectionHeading', text: '2. Reason for Non-Payment / Financial Hardship' },
          {
            type: 'paragraph',
            text: `The reason(s) contributing to the client’s inability to make timely repayment are as follows:\nReason for Non-Payment: ${v.defermentReason}`,
          },
          {
            type: 'checkboxGrid',
            title: 'Applicable circumstances, if any:',
            items: [
              { checked: Boolean(v.chkLossOfJob), label: 'Loss of employment / source of income' },
              { checked: Boolean(v.chkSalaryReduction), label: 'Reduction in salary/income' },
              { checked: Boolean(v.chkBusinessLoss), label: 'Business loss / business disruption' },
              { checked: Boolean(v.chkMultipleEmi), label: 'Multiple EMI and loan obligations' },
              { checked: Boolean(v.chkExcessiveDebt), label: 'Excessive debt burden' },
              { checked: Boolean(v.chkMedical), label: 'Medical/health-related expenditure' },
              { checked: Boolean(v.chkFamilyEmergency), label: 'Family emergency / financial responsibility' },
              { checked: Boolean(v.chkUnexpected), label: 'Unexpected financial obligations' },
              { checked: Boolean(v.chkCashFlow), label: 'Temporary cash-flow difficulties' },
              { checked: Boolean(v.chkOther), label: `Other: ${v.otherHardshipText || '______________________'}` },
            ],
          },
          {
            type: 'paragraph',
            text: "The above circumstances have materially affected the client’s present repayment capacity.",
          },
          { type: 'sectionHeading', text: '3. Client’s Intention to Resolve the Account' },
          {
            type: 'paragraph',
            text: "Despite the financial difficulties presently being faced, our client has expressed a clear and bona-fide intention to resolve the outstanding account and avoid prolonged financial and legal complications. The client has therefore approached us to facilitate communication with the lender and to place a reasonable settlement proposal before the Bank/NBFC. The proposal is being made without prejudice to the client’s rights and contentions, and solely with the intention of achieving an amicable resolution of the account.",
          },
          { type: 'sectionHeading', text: '4. Settlement Proposal' },
          {
            type: 'highlightBox',
            title: `Proposed Settlement Offer: ${v.proposedSettlementAmount}`,
            lines: [
              `Proposed Settlement Amount in Words: Rupees ${v.proposedSettlementWords} only.`,
              'The above amount represents the maximum amount that the client is presently able to arrange towards resolution of the account, subject to the Bank/NBFC accepting the proposal and confirming the settlement terms in writing.',
            ],
          },
          { type: 'sectionHeading', text: '5. Source and Availability of Settlement Funds' },
          {
            type: 'paragraph',
            text: 'The client proposes to arrange the settlement amount from presently available/arrangeable financial resources. The client is willing to make payment in accordance with the mutually agreed settlement terms, subject to receiving a formal written settlement approval from the Bank/NBFC.',
          },
        ],
      },
      {
        pageTitle: 'Page 2 · Detailed Bona-Fide Settlement Proposal (Clauses 6–11)',
        blocks: [
          { type: 'sectionHeading', text: '6. Request for Settlement Approval' },
          {
            type: 'paragraph',
            text: "In view of the circumstances stated above, we respectfully request the Bank/NBFC to consider the client’s proposal on a compassionate and commercially reasonable basis and provide an appropriate settlement offer. We request that the lender kindly consider:",
          },
          {
            type: 'bulletList',
            items: [
              'Acceptance of the proposed settlement amount;',
              'Waiver/reduction of applicable interest, penal interest, late-payment charges and other permissible charges, wherever applicable;',
              'Confirmation of the final settlement amount payable;',
              'Confirmation of the last date for payment;',
              'Written settlement/approval letter specifying the agreed terms and conditions; and',
              'Upon receipt of the agreed settlement amount, issuance of the appropriate No Dues Certificate / No Objection Certificate / Closure Letter, as applicable.',
            ],
          },
          { type: 'sectionHeading', text: '7. Request for Final and Full Resolution' },
          {
            type: 'paragraph',
            text: 'Subject to the Bank/NBFC accepting the proposal and the client complying fully with the agreed settlement terms, we request that payment of the agreed settlement amount be treated as full and final settlement of the concerned loan account, subject to the terms expressly recorded in the settlement letter. The lender is requested to confirm in writing the treatment of the account following settlement and the applicable reporting/closure status with the relevant credit information companies, in accordance with applicable law and regulatory requirements.',
          },
          { type: 'sectionHeading', text: '8. Request for Temporary Hold on Recovery Communication' },
          {
            type: 'paragraph',
            text: 'As the parties are presently attempting to arrive at a mutually acceptable resolution, we request that the concerned recovery department/authorised representatives be informed that a settlement proposal is under consideration. We further request that, during the period of active settlement discussions, communications concerning the account may be coordinated through the authorised channels mentioned below, wherever permissible. This request is made solely to facilitate structured negotiations and shall not be construed as preventing or obstructing any lawful remedy available to the lender.',
          },
          { type: 'sectionHeading', text: '9. Authorisation and Communication' },
          {
            type: 'paragraph',
            text: 'The client has authorised VC & ASSOCIATES, Advocates and consultants to assist with communication and negotiations concerning the proposed resolution of the account. A copy of the client’s Letter of Authority/Authorization may be enclosed with this proposal.',
          },
          {
            type: 'referenceBlock',
            items: [
              { label: 'Authorised Representative', value: v.repName },
              { label: 'Designation', value: v.repDesignation },
              { label: 'Mobile', value: v.repMobile },
              { label: 'Email', value: v.repEmail },
            ],
          },
          { type: 'sectionHeading', text: '10. Without Prejudice' },
          {
            type: 'paragraph',
            text: "This settlement proposal is made without prejudice and solely with the objective of exploring an amicable resolution. Nothing contained herein shall be construed as an unconditional admission of the outstanding amount, interest, charges, costs, liability or any other claim beyond the terms expressly agreed in a final written settlement arrangement. The client’s rights and remedies available under applicable law are expressly reserved.",
          },
          { type: 'sectionHeading', text: '11. Request for Written Response' },
          {
            type: 'paragraph',
            text: 'We request the Bank/NBFC to kindly review the proposal and communicate its decision at the earliest. In the event the proposed amount is not acceptable, we request the lender to communicate its best/revised settlement terms, enabling the parties to explore a mutually acceptable resolution. We remain available for further discussion and negotiation on behalf of our client. Thank you for your consideration.',
          },
          {
            type: 'signOff',
            lines: [
              'REGARDS',
              'VC AND ASSOCIATES,',
              'Advocates and consultants',
              'Authorised Representative of the Borrower',
              'Signature: _______________________________',
            ],
          },
        ],
      },
    ],
  },
];
