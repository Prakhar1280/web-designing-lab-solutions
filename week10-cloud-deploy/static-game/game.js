const API_URL = 'http://localhost:5001/api/endings';

const STORY = {
    start: {
        speaker: 'NYX',
        mood: 'curious',
        text: 'The Velvet Corridor seals behind you. Tell me quickly—why do you carry an unmarked keycard?',
        choices: [
            { label: 'Tell the truth: "I am auditing the archive security."', delta: 1, next: 'truth_audit' },
            { label: 'Bluff: "I work on the night maintenance crew."', delta: -1, next: 'bluff_crew' },
            { label: 'Stay calm: "Let us talk before jumping to conclusions."', delta: 0, next: 'calm_talk' }
        ]
    },
    truth_audit: {
        speaker: 'NYX',
        mood: 'pleased',
        text: 'An honest answer in a corridor built on lies. Interesting. What will you do with what you find?',
        choices: [
            { label: '"Share the report with you first."', delta: 2, next: 'final_check' },
            { label: '"Lock down the sector immediately."', delta: -1, next: 'final_check' }
        ]
    },
    bluff_crew: {
        speaker: 'NYX',
        mood: 'suspicious',
        text: 'Maintenance uniforms are slate grey, not midnight violet. Try again—who sent you?',
        choices: [
            { label: '"Fine. I was sent to verify the corridor logs."', delta: 1, next: 'final_check' },
            { label: '"Step aside. You have no authority here."', delta: -2, next: 'final_check' }
        ]
    },
    calm_talk: {
        speaker: 'NYX',
        mood: 'curious',
        text: 'Poise under pressure. Very well—if you had to choose, do you value order or transparency?',
        choices: [
            { label: '"Transparency, even when it is inconvenient."', delta: 1, next: 'final_check' },
            { label: '"Order. Secrets exist for a reason."', delta: 0, next: 'final_check' }
        ]
    },
    final_check: {
        speaker: 'NYX',
        mood: 'curious',
        text: 'One last question before the gate opens: do we leave as partners, or strangers?',
        choices: [
            { label: '"Partners—we both want the archive intact."', delta: 1, next: 'resolve' },
            { label: '"Strangers. I work alone."', delta: -1, next: 'resolve' }
        ]
    }
};

const MOOD_PATHS = {
    curious: 'M52 56 Q60 56 68 56',
    pleased: 'M50 54 Q60 63 70 54',
    suspicious: 'M50 58 Q60 52 70 58'
};

let attitude = 0;
let typeTimer = null;

const dialogueText = document.getElementById('dialogueText');
const speakerName = document.getElementById('speakerName');
const choicesBox = document.getElementById('choicesBox');
const attitudePill = document.getElementById('attitudePill');
const nyxMood = document.getElementById('nyxMood');
const nyxMouth = document.getElementById('nyxMouth');
const endingBanner = document.getElementById('endingBanner');

function getStanceLabel() {
    if (attitude >= 2) return 'ALLY';
    if (attitude <= -2) return 'HOSTILE';
    return 'NEUTRAL';
}

function updateHud(mood) {
    attitudePill.textContent = `ATTITUDE: ${getStanceLabel()} (${attitude >= 0 ? '+' : ''}${attitude})`;
    nyxMood.textContent = mood;
    nyxMouth.setAttribute('d', MOOD_PATHS[mood] || MOOD_PATHS.curious);
}

function typewrite(text, onDone) {
    clearInterval(typeTimer);
    dialogueText.textContent = '';
    let idx = 0;
    typeTimer = setInterval(() => {
        dialogueText.textContent += text[idx++];
        if (idx >= text.length) {
            clearInterval(typeTimer);
            if (onDone) onDone();
        }
    }, 18);
}

async function reportEnding(endingCode) {
    const note = document.getElementById('telemetryNote');
    try {
        const res = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ending: endingCode, attitude })
        });
        if (!res.ok) throw new Error();
        const data = await res.json();
        note.textContent = `Recorded on Dynamic API (${data.totalRuns} total runs logged).`;
    } catch {
        note.textContent = 'Static mode: start dynamic-api to log endings to the server.';
    }
}

function showEnding() {
    choicesBox.innerHTML = '';
    endingBanner.classList.remove('hidden');

    let code = 'RIVAL';
    let title = 'ENDING: NEUTRAL RIVAL';
    let desc = 'Nyx steps aside without trust. You exit the corridor with your keycard, watched closely.';
    let mood = 'suspicious';

    if (attitude >= 2) {
        code = 'ALLY';
        title = 'ENDING: NYX SEES YOU AS HER ALLY';
        desc = 'You balanced honesty and poise. Nyx hands you the master ledger and opens the inner gate.';
        mood = 'pleased';
    } else if (attitude <= -2) {
        code = 'CAUGHT';
        title = 'ENDING: LOCKED OUT';
        desc = 'Your hostility tripped the corridor alarm. The archive seals before you can reach the vault.';
        mood = 'suspicious';
    }

    updateHud(mood);
    document.getElementById('endingTitle').textContent = title;
    document.getElementById('endingDesc').textContent = desc;
    reportEnding(code);
}

function renderNode(nodeKey) {
    if (nodeKey === 'resolve') {
        showEnding();
        return;
    }
    const node = STORY[nodeKey];
    endingBanner.classList.add('hidden');
    speakerName.textContent = node.speaker;
    updateHud(node.mood);
    choicesBox.innerHTML = '';

    typewrite(node.text, () => {
        node.choices.forEach((choice) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'choice-btn';
            btn.textContent = choice.label;
            btn.addEventListener('click', () => {
                attitude += choice.delta;
                renderNode(choice.next);
            });
            choicesBox.appendChild(btn);
        });
    });
}

document.getElementById('restartBtn').addEventListener('click', () => {
    attitude = 0;
    renderNode('start');
});

renderNode('start');
