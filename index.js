const birthdaySong = document.getElementById("song-birthday");
const christmasSong = document.getElementById("song-christmas");

function switchSong(songToPlay, songToStop) {
    if (!songToPlay || !songToStop) return;
    songToStop.pause();
    songToStop.currentTime = 0;
    songToPlay.play().catch(() => {});
}


// 1. Grab DOM elements (messages live in data.js)
const giftGrid = document.getElementById("gift-grid");
const popup = document.getElementById("message-popup");
const popupSender = document.getElementById("popup-sender");
const popupText = document.getElementById("popup-text");
const popupPhoto = document.getElementById("popup-photo");
const closeBtn = document.getElementById("close-btn");
const prevBtn = document.getElementById("prev-btn");
const nextBtn = document.getElementById("next-btn");
const popupContent = popup.querySelector(".popup-content");
const progressCount = document.getElementById("progress-count");
const progressFill = document.getElementById("progress-fill");
const shuffleBtn = document.getElementById("shuffle-btn");
const finale = document.getElementById("finale");
const finalePhotos = document.getElementById("finale-photos");
const finaleCloseBtn = document.getElementById("finale-close");

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let currentIndex = 0;
let deckBusy = false;
let finaleShown = false;

// 2. Give each person their colour once, then shuffle the deck for real
const uniqueThemes = [
    "imperial-amethyst", // Emmanuel
    "royal-sapphire",    // Vince
    "oxblood-burgundy",  // Olamide
    "deep-peacock",      // Jennifer
    "burnished-bronze",  // Wisdom
    "smoky-taupe",       // Alban
    "aubergine",         // Praise
    "obsidian-charcoal", // Jocelyn
    "antique-rose",      // Lucian
    "champagne-mocha",   // Shaleen
    "slate-cobalt",      // Emeka
    "warm-garnet",       // Anne
    "velvet-plum",       // Irele
    "rose-quartz"        // Esther
];

birthdayMessages.forEach((item, index) => {
    item.theme = uniqueThemes[index % uniqueThemes.length];
    item.read = false;
});

function shuffleMessages() {
    for (let i = birthdayMessages.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [birthdayMessages[i], birthdayMessages[j]] = [birthdayMessages[j], birthdayMessages[i]];
    }
}

// 3. Render the cards (sealed envelopes)
function renderGifts() {
    let giftsHTML = "";

    birthdayMessages.forEach((item, index) => {
        // Initials are shown if someone has no photo yet
        const initials = item.sender.slice(0, 2).toUpperCase();
        const avatarHTML = item.image
            ? `<img src="${item.image}" alt="${item.sender}" class="member-photo">`
            : `<div class="member-photo member-initials" aria-hidden="true">${initials}</div>`;

        giftsHTML += `
            <div class="gift-card ${item.theme}${item.read ? " read" : ""}" onclick="unwrapGift(${index})"
                 tabindex="0" role="button" aria-label="${item.read ? `Birthday wish from ${item.sender}` : "Open a birthday wish"}">
                <div class="gift-stage">
                    <div class="envelope" aria-hidden="true">
                        <div class="env-back"></div>
                        <div class="env-letter"></div>
                        <div class="env-front"></div>
                        <div class="env-flap"></div>
                        <div class="env-seal">✦</div>
                    </div>
                    ${avatarHTML}
                </div>
                <div class="gift-tag"><span class="tag-closed">A birthday wish</span><span class="tag-open">From</span></div>
                <div class="sender-name"><span class="name-shown">${item.sender}</span></div>
            </div>
        `;
    });

    giftGrid.innerHTML = giftsHTML;
    updateProgress();
}

// 4. Progress counter
function updateProgress() {
    const total = birthdayMessages.length;
    const opened = birthdayMessages.filter((item) => item.read).length;
    progressCount.textContent = `${opened} of ${total} wishes opened`;
    progressFill.style.width = `${(opened / total) * 100}%`;
}

// 5. Deck: stack the cards, shuffle, then deal them out
function deckOffsets(cards) {
    const gridRect = giftGrid.getBoundingClientRect();
    const firstRect = cards[0].getBoundingClientRect();
    const deckX = gridRect.left + gridRect.width / 2;
    const deckY = firstRect.top + firstRect.height / 2;
    return {
        spread: Math.min(firstRect.width * 0.62, gridRect.width / 2 - firstRect.width / 2),
        offsets: cards.map((card) => {
            const r = card.getBoundingClientRect();
            return { x: deckX - (r.left + r.width / 2), y: deckY - (r.top + r.height / 2) };
        })
    };
}

async function shuffleAndDeal({ waitUntilVisible = true } = {}) {
    const cards = [...document.querySelectorAll(".gift-card")];
    giftGrid.classList.remove("dealt");
    giftGrid.classList.add("deck-mode");

    if (reduceMotion) {
        giftGrid.classList.add("dealt");
        giftGrid.classList.remove("deck-mode", "deck-ready");
        return;
    }

    const { spread, offsets } = deckOffsets(cards);
    const tilt = () => Math.random() * 6 - 3;
    const place = (card, i, extraX = 0, angle = tilt(), lift = 0) => {
        const stackY = -(parseInt(card.style.zIndex, 10) || 0) * 1.2;
        card.style.transform =
            `translate(${offsets[i].x + extraX}px, ${offsets[i].y + stackY - lift}px) rotate(${angle}deg)`;
    };

    // Gather into a deck (no animation)
    cards.forEach((card, i) => {
        card.style.transition = "none";
        card.style.zIndex = i + 1;
        place(card, i);
    });
    void giftGrid.offsetHeight; // apply before animating

    // Wait until the deck area is on screen before showing the shuffle
    if (waitUntilVisible) {
        await new Promise((resolve) => {
            const observer = new IntersectionObserver((entries) => {
                if (entries[0].isIntersecting) {
                    observer.disconnect();
                    resolve();
                }
            }, { rootMargin: "0px 0px -30% 0px" });
            observer.observe(giftGrid);
        });
    }

    giftGrid.classList.add("deck-ready");
    await wait(600);

    // Shuffle: split into two piles, then riffle them back together
    for (let round = 0; round < 3; round++) {
        cards.forEach((card, i) => {
            card.style.transition = "transform 0.32s cubic-bezier(0.4, 0, 0.2, 1)";
            const left = i % 2 === 0;
            place(card, i, left ? -spread : spread, left ? -10 : 10, 10);
        });
        await wait(360);

        const newOrder = cards.map((_, i) => i + 1).sort(() => Math.random() - 0.5);
        cards.forEach((card, i) => {
            card.style.zIndex = newOrder[i];
            card.style.transition = `transform 0.3s cubic-bezier(0.4, 0, 0.2, 1) ${newOrder[i] * 18}ms`;
            place(card, i);
        });
        await wait(300 + cards.length * 18 + 120);
    }

    await wait(250);

    // Deal: top of the deck first
    const dealOrder = [...cards].sort((a, b) => b.style.zIndex - a.style.zIndex);
    dealOrder.forEach((card, n) => {
        card.style.transition = `transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) ${n * 110}ms`;
        card.style.transform = "translate(0, 0) rotate(0deg)";
    });
    await wait(dealOrder.length * 110 + 650);

    // Hand control back to normal hover/click styles
    cards.forEach((card) => {
        card.style.transition = "";
        card.style.transform = "";
        card.style.zIndex = "";
    });
    giftGrid.classList.add("dealt");
    giftGrid.classList.remove("deck-mode", "deck-ready");
}

// "Shuffle again": sweep the cards into a deck, reshuffle, deal again
async function reshuffle() {
    if (deckBusy) return;
    deckBusy = true;
    shuffleBtn.disabled = true;

    if (!reduceMotion) {
        const cards = [...document.querySelectorAll(".gift-card")];
        const { offsets } = deckOffsets(cards);
        giftGrid.classList.add("deck-mode", "deck-ready");
        cards.forEach((card, i) => {
            card.style.zIndex = i + 1;
            card.style.transition = `transform 0.5s cubic-bezier(0.4, 0, 0.2, 1) ${i * 25}ms`;
            card.style.transform =
                `translate(${offsets[i].x}px, ${offsets[i].y - (i + 1) * 1.2}px) rotate(${Math.random() * 6 - 3}deg)`;
        });
        await wait(500 + cards.length * 25 + 100);
    }

    shuffleMessages();
    renderGifts();
    await shuffleAndDeal({ waitUntilVisible: false });

    deckBusy = false;
    shuffleBtn.disabled = false;
}

shuffleBtn.addEventListener("click", reshuffle);

// 6. Open an envelope, then show the message
function unwrapGift(index) {
    if (deckBusy) return;
    const card = document.querySelectorAll(".gift-card")[index];
    if (!card || card.classList.contains("read")) {
        openGift(index);
        return;
    }
    if (birthdaySong && christmasSong && birthdaySong.paused && christmasSong.paused) {
        switchSong(birthdaySong, christmasSong);
    }
    if (card.classList.contains("unwrapping")) return;
    card.classList.add("unwrapping");

    setTimeout(() => {
        const r = card.getBoundingClientRect();
        burstConfetti(r.left + r.width / 2, r.top + r.height / 2, 70);
    }, 350);

    setTimeout(() => {
        card.classList.remove("unwrapping");
        openGift(index);
    }, 950);
}

function openGift(index) {
    currentIndex = index;
    const selectedMessage = birthdayMessages[index];

    popupContent.classList.remove("switching");
    void popupContent.offsetWidth;
    popupContent.classList.add("switching");

    popupSender.textContent = selectedMessage.sender;
    popupText.textContent = selectedMessage.message;
    popupPhoto.src = selectedMessage.image || "";
    popupPhoto.alt = selectedMessage.sender;
    popupPhoto.parentElement.style.display = selectedMessage.image ? "" : "none";
    popup.classList.remove("hidden");
    popup.classList.add("active");
    document.body.classList.add("popup-open");

    selectedMessage.read = true;
    const card = document.querySelectorAll(".gift-card")[index];
    if (card) {
        card.classList.add("read");
        card.setAttribute("aria-label", `Birthday wish from ${selectedMessage.sender}`);
    }
    updateProgress();
}

// 7. Close popup (and show the finale once every wish is read)
function closePopup() {
    popup.classList.add("hidden");
    popup.classList.remove("active");
    document.body.classList.remove("popup-open");

    const allRead = birthdayMessages.every((item) => item.read);
    if (allRead && !finaleShown) {
        finaleShown = true;
        setTimeout(showFinale, 400);
    }
}

closeBtn.addEventListener("click", closePopup);

window.addEventListener("click", function (event) {
    if (event.target === popup) closePopup();
    if (event.target === finale) hideFinale();
});

// Previous / Next navigation
prevBtn.addEventListener("click", () => showPrev());
nextBtn.addEventListener("click", () => showNext());

function showNext() {
    openGift((currentIndex + 1) % birthdayMessages.length);
}

function showPrev() {
    openGift((currentIndex - 1 + birthdayMessages.length) % birthdayMessages.length);
}

// Keyboard: Enter/Space opens a focused card; arrows move between wishes; Esc closes
document.addEventListener("keydown", (event) => {
    const popupOpen = !popup.classList.contains("hidden");
    const finaleOpen = !finale.classList.contains("hidden");

    if (finaleOpen) {
        if (event.key === "Escape") hideFinale();
        return;
    }

    if (popupOpen) {
        if (event.key === "ArrowRight") showNext();
        else if (event.key === "ArrowLeft") showPrev();
        else if (event.key === "Escape") closePopup();
        else return;
        event.preventDefault();
        return;
    }

    const card = event.target.closest && event.target.closest(".gift-card");
    if (card && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        const index = [...document.querySelectorAll(".gift-card")].indexOf(card);
        unwrapGift(index);
    }
});

// Swipe left/right on the message to move between wishes
let touchStartX = 0;
let touchStartY = 0;
popupContent.addEventListener("touchstart", (event) => {
    touchStartX = event.changedTouches[0].clientX;
    touchStartY = event.changedTouches[0].clientY;
}, { passive: true });

popupContent.addEventListener("touchend", (event) => {
    const dx = event.changedTouches[0].clientX - touchStartX;
    const dy = event.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        if (dx < 0) showNext();
        else showPrev();
    }
}, { passive: true });

// 8. Finale: everyone together
function showFinale() {
    finalePhotos.innerHTML = birthdayMessages
        .map((item, i) => {
            const pic = item.image
                ? `<img src="${item.image}" alt="${item.sender}">`
                : `<span class="finale-initials">${item.sender.slice(0, 2).toUpperCase()}</span>`;
            return `<figure class="finale-person" style="animation-delay:${0.5 + i * 0.08}s">${pic}<figcaption>${item.sender}</figcaption></figure>`;
        })
        .join("");

    finale.classList.remove("hidden");
    document.body.classList.add("popup-open");

    const w = window.innerWidth;
    const h = window.innerHeight;
    [0, 450, 900, 1500].forEach((delay, n) => {
        setTimeout(() => {
            burstConfetti(w * (n % 2 ? 0.8 : 0.2), h * 0.35, 120);
            burstConfetti(w * 0.5, h * 0.25, 90);
        }, delay);
    });
    switchSong(christmasSong, birthdaySong);
}

function hideFinale() {
    finale.classList.add("hidden");
    document.body.classList.remove("popup-open");
    switchSong(birthdaySong, christmasSong);
}
finaleCloseBtn.addEventListener("click", hideFinale);

// 9. Confetti (a small canvas, no libraries)
const confettiCanvas = document.createElement("canvas");
confettiCanvas.className = "confetti-canvas";
document.body.appendChild(confettiCanvas);
const confettiCtx = confettiCanvas.getContext("2d");
const confettiColors = ["#f5d76e", "#d4a017", "#fde047", "#ffffff", "#c084fc", "#fb7185"];
let confettiPieces = [];
let confettiRunning = false;

function sizeConfettiCanvas() {
    const dpr = window.devicePixelRatio || 1;
    confettiCanvas.width = window.innerWidth * dpr;
    confettiCanvas.height = window.innerHeight * dpr;
    confettiCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
sizeConfettiCanvas();
window.addEventListener("resize", sizeConfettiCanvas);

function burstConfetti(x, y, count = 80) {
    if (reduceMotion) return;
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 9 + 3;
        confettiPieces.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 5,
            w: Math.random() * 7 + 5,
            h: Math.random() * 4 + 3,
            rot: Math.random() * Math.PI,
            vr: (Math.random() - 0.5) * 0.3,
            color: confettiColors[Math.floor(Math.random() * confettiColors.length)],
            life: 0,
            maxLife: 110 + Math.random() * 60
        });
    }
    if (!confettiRunning) {
        confettiRunning = true;
        requestAnimationFrame(drawConfetti);
    }
}

function drawConfetti() {
    confettiCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    confettiPieces = confettiPieces.filter((p) => p.life < p.maxLife && p.y < window.innerHeight + 40);

    confettiPieces.forEach((p) => {
        p.life++;
        p.vy += 0.22;
        p.vx *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;

        confettiCtx.save();
        confettiCtx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
        confettiCtx.translate(p.x, p.y);
        confettiCtx.rotate(p.rot);
        confettiCtx.fillStyle = p.color;
        confettiCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.life / 6)));
        confettiCtx.restore();
    });

    if (confettiPieces.length) {
        requestAnimationFrame(drawConfetti);
    } else {
        confettiRunning = false;
        confettiCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
}

// 10. Spawn multi-depth Christmas snow & gold sparkles
function createSnowflakes() {
    const snowLayer = document.querySelector(".snow-layer");
    if (!snowLayer) return;

    const flakes = ["❄", "❅", "❆", "✦"];
    const totalFlakes = 38;

    for (let i = 0; i < totalFlakes; i++) {
        const flake = document.createElement("span");
        const isGold = i % 5 === 0;
        flake.className = isGold ? "snowflake gold" : "snowflake";
        flake.textContent = isGold ? "✦" : flakes[i % 3];

        const size = Math.random() * 14 + 10; // 10px to 24px
        const left = Math.random() * 100; // 0% to 100%
        const duration = Math.random() * 7 + 7; // 7s to 14s
        const delay = Math.random() * -14; // start already distributed across viewport
        const opacity = Math.random() * 0.5 + 0.45;

        flake.style.left = `${left}%`;
        flake.style.fontSize = `${size}px`;
        flake.style.opacity = opacity;
        flake.style.animationDuration = `${duration}s`;
        flake.style.animationDelay = `${delay}s`;

        if (size < 14) {
            flake.style.filter = "blur(1px)";
        }

        snowLayer.appendChild(flake);
    }
}

// Run on page load
shuffleMessages();
renderGifts();
createSnowflakes();
deckBusy = true;
shuffleAndDeal().then(() => {
    deckBusy = false;
});
