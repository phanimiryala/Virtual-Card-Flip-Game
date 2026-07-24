import React, { useCallback, useEffect, useState, useRef } from "react";
import BurgerImg from "./Burger.jpg";
import PizzaImg from "./Pizza.jpg";
import FriesImg from "./Fries.jpg";
import SaladImg from "./Salad.jpg";
import TacosImg from "./Tacos.jpg";
import SushiImg from "./Sushi.jpg";
import "./App.css";

const foodItems = [
  { id: 0, label: "Burger", color: "#ff7f50", image: BurgerImg },
  { id: 1, label: "Pizza", color: "#f7d154", image: PizzaImg },
  { id: 2, label: "Fries", color: "#f5a623", image: FriesImg },
  { id: 3, label: "Salad", color: "#6fbf73", image: SaladImg },
  { id: 4, label: "Tacos", color: "#ffbe76", image: TacosImg },
  { id: 5, label: "Sushi", color: "#5ec3ff", image: SushiImg },
];

const difficulties = [
  { label: "Easy", pairCount: 3, time: 90, reward: 70, penalty: 10 },
  { label: "Medium", pairCount: 6, time: 75, reward: 50, penalty: 15 },
  { label: "Hard", pairCount: 6, time: 55, reward: 35, penalty: 20 },
];

function shuffle(array) {
  return [...array].sort(() => Math.random() - 0.5);
}

const buildDeck = (difficulty) => {
  const selected = foodItems.slice(0, difficulty.pairCount);
  return shuffle(
    selected.flatMap((item, index) => [
      { id: index * 2, label: item.label, color: item.color, image: item.image },
      { id: index * 2 + 1, label: item.label, color: item.color, image: item.image },
    ])
  );
};

function Card({ card, flipped, solved, disabled, onClick }) {
  return (
    <div
      className={`card ${flipped || solved ? 'flipped' : ''} ${solved ? 'solved' : ''}`}
      onClick={() => !disabled && onClick()}
    >
      <div className="card-inner">
        <div className="card-front">
          <div className="card-cover">?</div>
        </div>
        <div className="card-back">
          <img src={card.image} alt={card.label} />
          <div className="card-label">{card.label}</div>
        </div>
      </div>
    </div>
  );
}

function App() {
  const [difficulty, setDifficulty] = useState(difficulties[1]);
  const [cards, setCards] = useState(() => buildDeck(difficulties[1]));
  const [flippedCards, setFlippedCards] = useState([]);
  const [solvedCards, setSolvedCards] = useState([]);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(difficulties[1].time);
  const [gameStatus, setGameStatus] = useState("Ready to play — choose a difficulty and start the round.");
  const [gameOver, setGameOver] = useState(false);
  const [highScore, setHighScore] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const gameSectionRef = useRef(null);

  const playSound = useCallback((type) => {
    if (!soundEnabled || typeof window === "undefined") return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const audioCtx = new AudioContext();
    const oscillator = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const tones = {
      click: 520,
      match: 780,
      mismatch: 240,
      win: 980,
      end: 220,
    };
    oscillator.type = "triangle";
    oscillator.frequency.value = tones[type] || 440;
    oscillator.connect(gain);
    gain.connect(audioCtx.destination);
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.1);
    oscillator.onended = () => audioCtx.close();
  }, [soundEnabled]);

  useEffect(() => {
    if (gameOver || cards.length === 0) return;

    if (solvedCards.length === cards.length) {
      setGameOver(true);
      setGameStatus("🎉 Amazing! You matched all pairs!");
      playSound("win");
      return;
    }

    if (timeLeft <= 0) {
      setGameOver(true);
      setGameStatus("⏱ Time's up! Try again.");
      playSound("end");
      return;
    }

    const interval = setInterval(() => {
      setTimeLeft((prev) => Math.max(prev - 1, 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [gameOver, solvedCards.length, cards.length, timeLeft, playSound]);

  useEffect(() => {
    const handleScroll = () => setShowScrollTop(window.scrollY > 450);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const storedScore = Number(localStorage.getItem("food-memory-highscore")) || 0;
    setHighScore(storedScore);
  }, []);

  useEffect(() => {
    if (score > highScore) {
      localStorage.setItem("food-memory-highscore", score.toString());
      setHighScore(score);
    }
  }, [score, highScore]);

  const scrollToTop = () => document.getElementById("hero-section")?.scrollIntoView({ behavior: "smooth" });

  useEffect(() => {
    if (flippedCards.length !== 2) return;

    const [first, second] = flippedCards;
    const isMatch = first.label === second.label;
    if (isMatch) {
      setScore((prev) => prev + difficulty.reward);
      setGameStatus(`Perfect! ${first.label} matched.`);
      playSound("match");
    } else {
      setScore((prev) => Math.max(prev - difficulty.penalty, 0));
      setGameStatus("Not a match. Keep trying!");
      playSound("mismatch");
    }

    const timeout = setTimeout(() => {
      setFlippedCards([]);
      if (isMatch) {
        setSolvedCards((prev) => [...prev, first.id, second.id]);
      }
    }, 1500);

    return () => clearTimeout(timeout);
  }, [flippedCards, difficulty.reward, difficulty.penalty, playSound]);

  const handleCardClick = (card) => {
    if (gameOver || flippedCards.length >= 2 || solvedCards.includes(card.id)) return;
    if (soundEnabled) playSound("click");
    setFlippedCards((prev) => [...prev, card]);
  };

  const startGame = () => {
    setScore(0);
    setTimeLeft(difficulty.time);
    setSolvedCards([]);
    setFlippedCards([]);
    setGameOver(false);
    setGameStatus("Match the pairs before time runs out!");
    setCards(buildDeck(difficulty));
    gameSectionRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const restartGame = () => {
    setScore(0);
    setTimeLeft(difficulty.time);
    setSolvedCards([]);
    setFlippedCards([]);
    setGameOver(false);
    setGameStatus("New round started. Good luck!");
    setCards(buildDeck(difficulty));
    gameSectionRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const endGame = () => {
    setGameOver(true);
    setGameStatus("Game ended. Scroll up or press Home to restart anytime.");
    document.getElementById("hero-section")?.scrollIntoView({ behavior: "smooth" });
  };

  const changeDifficulty = (option) => {
    setDifficulty(option);
    setScore(0);
    setTimeLeft(option.time);
    setSolvedCards([]);
    setFlippedCards([]);
    setGameOver(false);
    setGameStatus(`Difficulty: ${option.label}. Ready to start.`);
    setCards(buildDeck(option));
  };

  return (
    <div className="App">
      <div className="page-background">
        <span className="shape shape-1" />
        <span className="shape shape-2" />
        <span className="shape shape-3" />
        <span className="shape shape-4" />
      </div>
      <header className="site-header">
        <div className="brand-group">
          <div className="brand-mark">🍔</div>
          <div>
            <p className="brand-label">Food Memory Match</p>
            <p className="brand-tag">A fun, interactive memory game</p>
          </div>
        </div>
        <nav className="site-nav">
          <button className="nav-link" onClick={() => document.getElementById("hero-section")?.scrollIntoView({ behavior: "smooth" })}>
            Home
          </button>
          <button className="nav-link" onClick={() => document.getElementById("overview-section")?.scrollIntoView({ behavior: "smooth" })}>
            About
          </button>
          <button className="nav-link" onClick={() => gameSectionRef.current?.scrollIntoView({ behavior: "smooth" })}>
            Play Game
          </button>
          <button className="nav-link" onClick={() => document.getElementById("features-section")?.scrollIntoView({ behavior: "smooth" })}>
            Features
          </button>
        </nav>
      </header>

      {showTutorial && (
        <div className="tutorial-overlay">
          <div className="tutorial-panel">
            <div className="tutorial-header">
              <div>
                <p className="eyebrow">Tutorial</p>
                <h2>How to play Food Memory Match</h2>
              </div>
              <button className="tutorial-close" onClick={() => setShowTutorial(false)}>
                ×
              </button>
            </div>
            <div className="tutorial-body">
              <p>Flip two cards to reveal food items. If the pictures match, you earn points. If you miss, you lose some time and score.</p>
              <ul>
                <li>Choose a difficulty and start the game.</li>
                <li>Match all pairs before the timer finishes.</li>
                <li>Use restart if you want a fresh board.</li>
                <li>Turn sound on or off while playing.</li>
              </ul>
            </div>
            <button className="primary-button tutorial-action" onClick={() => { setShowTutorial(false); startGame(); }}>
              Play now
            </button>
          </div>
        </div>
      )}

      <main>
        <section className="hero-section" id="hero-section">
          <div className="hero-copy large-copy">
            <p className="eyebrow">Memory Game</p>
            <h1>Test your memory with delicious food pairs!</h1>
            <p className="hero-description">
              Flip cards to find matching food items. Beat the timer, earn points, and challenge yourself with different difficulty levels. Simple, fun, and addictive!
            </p>
            <div className="hero-actions">
              <button className="primary-button" onClick={startGame}>
                Start Playing
              </button>
              <button className="secondary-button" onClick={() => document.getElementById("overview-section")?.scrollIntoView({ behavior: "smooth" })}>
                Learn More
              </button>
              <button className="secondary-button" onClick={() => setShowTutorial(true)}>
                How to play
              </button>
            </div>
          </div>
          <div className="hero-preview">
            <div className="preview-card preview-card-large">
              <img src={SushiImg} alt="Game preview" />
              <span>Beautiful food cards</span>
            </div>
            <div className="preview-row">
              <div className="preview-card"><img src={PizzaImg} alt="Score" /><span>Score system</span></div>
              <div className="preview-card"><img src={TacosImg} alt="Timer" /><span>Countdown timer</span></div>
            </div>
          </div>
        </section>

        <section className="overview-section" id="overview-section">
          <div className="overview-card">
            <h2>How to Play Food Memory Match</h2>
            <p>
              Click on cards to flip them over and reveal the food underneath. Find two matching cards to score points. Match all pairs before the time runs out to win!
            </p>
          </div>
          <div className="overview-grid">
            <article>
              <h3>Easy to Learn</h3>
              <p>Simple rules: flip, match, repeat. No complicated controls.</p>
            </article>
            <article>
              <h3>Multiple Levels</h3>
              <p>Choose from Easy, Medium, or Hard for varying challenge.</p>
            </article>
            <article>
              <h3>Score & Time</h3>
              <p>Earn points for matches, lose for misses. Beat the clock!</p>
            </article>
          </div>
        </section>

        <section className="game-section" ref={gameSectionRef}>
          <div className="game-shell-new">
            <div className="game-header-panel">
              <div>
                <p className="eyebrow">Game Board</p>
                <h2>Find the matching pairs!</h2>
              </div>
              <div className="game-actions">
                <button className="secondary-button" onClick={restartGame}>Restart</button>
                <button className="secondary-button" onClick={endGame}>End Game</button>
                <button className="primary-button" onClick={startGame}>New Game</button>
              </div>
            </div>

            <div className="game-layout">
              <aside className="game-sidebar">
                <div className="status-panel">
                  <p className="status-label">Status</p>
                  <h3>{gameStatus}</h3>
                </div>

                <div className="metric-grid">
                  <div className="metric-card">
                    <span>Score</span>
                    <strong>{score}</strong>
                  </div>
                  <div className="metric-card">
                    <span>Time</span>
                    <strong>{timeLeft}s</strong>
                  </div>
                  <div className="metric-card">
                    <span>Level</span>
                    <strong>{difficulty.label}</strong>
                  </div>
                  <div className="metric-card highscore-card">
                    <span>High score</span>
                    <strong>{highScore}</strong>
                  </div>
                </div>

                <div className="difficulty-panel">
                  <p className="status-label">Difficulty</p>
                  <div className="difficulty-selector-side">
                    {difficulties.map((option) => (
                      <button
                        key={option.label}
                        className={option.label === difficulty.label ? "difficulty-button active" : "difficulty-button"}
                        onClick={() => changeDifficulty(option)}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="sound-panel">
                  <p className="status-label">Sound</p>
                  <button
                    className={soundEnabled ? "difficulty-button active" : "difficulty-button"}
                    onClick={() => setSoundEnabled((prev) => !prev)}
                    type="button"
                  >
                    {soundEnabled ? "Sound is ON" : "Sound is OFF"}
                  </button>
                </div>

                <div className="game-notes">
                  <h3>Rules</h3>
                  <ul>
                    <li>Click cards to flip them</li>
                    <li>Find matching pairs</li>
                    <li>Score points, watch the time</li>
                  </ul>
                </div>
              </aside>

              <div className="game-board">
                <div className="cards-grid">
                  {cards.map((card) => (
                    <Card
                      key={card.id}
                      card={card}
                      flipped={flippedCards.some((c) => c.id === card.id)}
                      solved={solvedCards.includes(card.id)}
                      disabled={gameOver}
                      onClick={() => handleCardClick(card)}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="features-section" id="features-section">
          <div className="feature-copy">
            <p className="eyebrow">Game Features</p>
            <h2>Why you'll love playing</h2>
          </div>
          <div className="feature-grid">
            <article>
              <h3>Smooth Animations</h3>
              <p>Cards flip with beautiful CSS animations for a satisfying experience.</p>
            </article>
            <article>
              <h3>Responsive Design</h3>
              <p>Play on desktop or mobile - the game adapts to any screen size.</p>
            </article>
            <article>
              <h3>Progressive Challenge</h3>
              <p>Start easy and work your way up to harder difficulties.</p>
            </article>
            <article>
              <h3>Instant Feedback</h3>
              <p>Get immediate feedback on matches and your current score.</p>
            </article>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <p>Food Memory Match — Built with React for fun and learning.</p>
      </footer>
      <button
        className={`scroll-top-button ${showScrollTop ? "visible" : ""}`}
        onClick={scrollToTop}
        type="button"
      >
        ↑ Back to top
      </button>
    </div>
  );
}

export default App;
