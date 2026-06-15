// relay.js
const questionsData = { "affirmative": [], "negative": [], "interrogative": [], "short": [] };

const basePlans = [
    { base: "hack", objSing: "the secure mainframe", objPlur: "the server nodes" },
    { base: "bypass", objSing: "the firewall layer", objPlur: "the firewalls" },
    { base: "override", objSing: "the terminal core", objPlur: "the terminal cores" },
    { base: "download", objSing: "the decrypted log", objPlur: "the proxy logs" },
    { base: "encrypt", objSing: "the data packet", objPlur: "the server databases" },
    { base: "reboot", objSing: "the network gateway", objPlur: "the system nodes" },
    { base: "access", objSing: "the private terminal", objPlur: "the mainframe files" },
    { base: "optimize", objSing: "the AI database", objPlur: "the cyber systems" }
];

const subjectsSingular3rd = ["He", "She", "It", "Tom", "Sarah", "The hacker", "My partner", "The program", "The AI", "Alex"];
const subjectsOtherPersons = ["I", "You", "We", "They", "My friends", "The operators"];

// 1. AFFIRMATIF (150 Qs)
for (let i = 0; i < 75; i++) {
    let sub = subjectsSingular3rd[i % subjectsSingular3rd.length]; let p = basePlans[i % basePlans.length];
    questionsData.affirmative.push({ text: `${sub} ... (${p.base}) ${p.objSing} tonight.`, answer: `is going to ${p.base}`, rule: "Futur intentionnel singulier ➔ Utilisez 'is' + going to + base verbale." });
}
for (let i = 0; i < 75; i++) {
    let sub = subjectsOtherPersons[i % subjectsOtherPersons.length]; let p = basePlans[i % basePlans.length];
    let aux = sub === "I" ? "am" : "are";
    questionsData.affirmative.push({ text: `${sub} ... (${p.base}) ${p.objPlur} next hour.`, answer: `${aux} going to ${p.base}`, rule: `Sujet '${sub}' ➔ Utilisez l'auxiliaire '${aux}' + going to + base verbale.` });
}

// 2. NÉGATIF (150 Qs)
for (let i = 0; i < 75; i++) {
    let sub = subjectsSingular3rd[i % subjectsSingular3rd.length]; let p = basePlans[i % basePlans.length];
    questionsData.negative.push({ text: `${sub} ... (not / ${p.base}) ${p.objSing}.`, answer: `isn't going to ${p.base}`, rule: "Forme négative singulière contractée ➔ 'is not' devient 'isn't' + going to + base verbale." });
}
for (let i = 0; i < 75; i++) {
    let sub = subjectsOtherPersons[i % subjectsOtherPersons.length]; let p = basePlans[i % basePlans.length];
    let auxNot = sub === "I" ? "am not" : "aren't";
    questionsData.negative.push({ text: `${sub} ... (not / ${p.base}) ${p.objPlur}.`, answer: `${auxNot} going to ${p.base}`, rule: `Forme négative avec '${sub}' ➔ l'auxiliaire porte la négation : '${auxNot}' + going to + base verbale.` });
}

// 3. INTERROGATIF (150 Qs)
for (let i = 0; i < 75; i++) {
    let sub = subjectsSingular3rd[i % subjectsSingular3rd.length]; let p = basePlans[i % basePlans.length];
    let subText = sub.toLowerCase();
    questionsData.interrogative.push({ text: `... ${subText} (${p.base}) ${p.objSing}?`, answer: `Is ${subText} going to ${p.base}`, rule: "Question singulière (Be Going To) ➔ seul l'auxiliaire 'Is' bascule devant le sujet : Is + sujet + going to + base ?" });
}
for (let i = 0; i < 75; i++) {
    let sub = subjectsOtherPersons[i % subjectsOtherPersons.length]; let p = basePlans[i % basePlans.length];
    let aux = sub === "I" ? "Am" : "Are";
    let subText = sub === "I" ? "I" : sub.toLowerCase();
    questionsData.interrogative.push({ text: `... ${subText} (${p.base}) ${p.objPlur}?`, answer: `${aux} ${subText} going to ${p.base}`, rule: `Question avec '${sub}' ➔ structure inversée : ${aux} + sujet + going to + base verbale ?` });
}

// 4. RÉPONSES BRÈVES (150 Qs)
const proSing = ["he", "she", "it"]; const proPlur = ["they", "we", "you"];
for (let i = 0; i < 50; i++) {
    let p = proSing[i % proSing.length]; let pPlan = basePlans[i % basePlans.length];
    questionsData.short.push({ text: `Is ${p} going to ${pPlan.base} the link? Yes, ${p} ...`, answer: "is", rule: "Réponse brève affirmative ➔ reprenez uniquement l'auxiliaire BE ('is'). N'ajoutez jamais 'going to' !" });
}
for (let i = 0; i < 50; i++) {
    let p = proPlur[i % proPlur.length]; let pPlan = basePlans[i % basePlans.length];
    questionsData.short.push({ text: `Are ${p} going to ${pPlan.base} the grid? No, ${p} ...`, answer: "aren't", rule: "Réponse brève négative ➔ reprenez uniquement l'auxiliaire contracté ('aren't'). Omettez le reste !" });
}
for (let i = 0; i < 50; i++) {
    let pPlan = basePlans[i % basePlans.length];
    questionsData.short.push({ text: `Are you going to ${pPlan.base} the node? Yes, I ...`, answer: "am", rule: "À la question 'Are you going to...?', formulez la réponse courte à la 1ère personne : 'Yes, I am'." });
}