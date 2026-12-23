(() => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  const canvas = document.getElementById("snow");
  const context = canvas.getContext("2d");
  const mouse = { x: -1000, y: -1000 };
  let flakes = [];
  let pieces = [];
  let ball = null;

  const card = document.querySelector("main");
  const STEP = 4;
  const MARGIN = 16;
  let cardHeap = [];
  let groundHeap = [];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    cardHeap = [];
    groundHeap = [];
    const count = Math.min(180, Math.floor(canvas.width / 7));
    flakes = Array.from({ length: count }, () => createFlake(Math.random() * canvas.height));
  }

  function createFlake(y) {
    return {
      x: Math.random() * canvas.width,
      y: y,
      radius: 1 + Math.random() * 2.5,
      speed: 0.4 + Math.random() * 0.8,
      push: 0,
      phase: Math.random() * 6.28
    };
  }

  function drawCircle(x, y, radius, alpha) {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    context.fill();
  }

  function cardBase() {
    const rect = card.getBoundingClientRect();
    return { heap: cardHeap, left: rect.left + MARGIN, width: rect.width - MARGIN * 2, y: rect.top, max: 18 };
  }

  function groundBase() {
    return { heap: groundHeap, left: 0, width: canvas.width, y: canvas.height, max: 45 };
  }

  function addSnow(base, x, amount) {
    const column = Math.floor((x - base.left) / STEP);
    const last = Math.floor(base.width / STEP);

    for (let k = -8; k <= 8; k++) {
      const i = column + k;

      if (i >= 0 && i <= last) {
        const edge = Math.min(1, (Math.min(i, last - i) + 2) / 12);
        const wave = 0.75 + 0.18 * Math.sin(i * 0.13) + 0.07 * Math.sin(i * 0.37);
        const limit = base.max * wave * edge;
        base.heap[i] = Math.min(limit, (base.heap[i] ?? 0) + amount * (1 - Math.abs(k) / 9));
      }
    }
  }

  function land(base, flake, previousY) {
    const offset = flake.x - base.left;

    if (offset < 0 || offset > base.width) {
      return false;
    }

    const surface = base.y - (base.heap[Math.floor(offset / STEP)] ?? 0);

    if (previousY > surface || flake.y < surface) {
      return false;
    }

    addSnow(base, flake.x, 3);
    return true;
  }

  function updateHeap(base) {
    const reach = ball ? ball.radius : 10;
    context.beginPath();
    context.moveTo(base.left, base.y);

    for (let i = 0; i * STEP <= base.width; i++) {
      const x = base.left + i * STEP;
      let height = base.heap[i] ?? 0;
      const touched = height > 0
        && Math.abs(x - mouse.x) < reach
        && mouse.y + reach > base.y - height
        && mouse.y - reach < base.y;

      if (touched) {
        if (ball) {
          ball.radius = Math.min(32, ball.radius + height * 0.03);
        } else if (Math.random() < 0.3) {
          pieces.push({ x: x, y: base.y - height, vx: Math.random() * 2 - 1, vy: -1, radius: 2, big: false, life: 40 });
        }

        height = 0;
        base.heap[i] = 0;
      }

      context.lineTo(x, base.y - height);
    }

    context.lineTo(base.left + base.width, base.y);
    context.fillStyle = "#eef5ff";
    context.fill();
  }

  function updateFlake(flake, bases) {
    const dx = flake.x - mouse.x;
    const dy = flake.y - mouse.y;
    const distance = Math.hypot(dx, dy);

    if (ball && distance < ball.radius + flake.radius) {
      ball.radius = Math.min(32, ball.radius + 0.5);
      Object.assign(flake, createFlake(-10));
      return;
    }

    if (!ball && distance < 30) {
      flake.push += (dx / (distance || 1)) * 0.5;
    }

    flake.push *= 0.95;
    flake.phase += 0.02;
    flake.x += flake.push + Math.sin(flake.phase) * 0.3;
    const previousY = flake.y;
    flake.y += flake.speed;

    if (bases.some(base => land(base, flake, previousY)) || flake.y > canvas.height + 5) {
      Object.assign(flake, createFlake(-10));
    }

    flake.x = (flake.x + canvas.width) % canvas.width;
  }

  function throwBall() {
    if (!ball) {
      return;
    }

    pieces.push({ x: mouse.x, y: mouse.y, vx: ball.vx, vy: ball.vy, radius: ball.radius, big: true, life: 1 });
    ball = null;
  }

  function burst(piece) {
    for (let i = 0; i < 24; i++) {
      const angle = Math.PI + Math.random() * Math.PI;
      const speed = 2 + Math.random() * 5;
      pieces.push({
        x: piece.x, y: piece.y,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        radius: 1 + Math.random() * 3, big: false, life: 40
      });
    }

    addSnow(groundBase(), piece.x, piece.radius);
  }

  function updatePiece(piece) {
    piece.x += piece.vx;
    piece.y += piece.vy;
    piece.vy += 0.3;

    if (!piece.big) {
      piece.life--;
      return;
    }

    if (piece.x < piece.radius || piece.x > canvas.width - piece.radius) {
      piece.x = Math.max(piece.radius, Math.min(canvas.width - piece.radius, piece.x));
      piece.vx = -piece.vx * 0.6;
    }

    if (piece.y >= canvas.height - piece.radius) {
      piece.y = canvas.height - piece.radius;
      piece.life = 0;
      burst(piece);
    }
  }

  function frame() {
    context.clearRect(0, 0, canvas.width, canvas.height);

    const bases = [cardBase(), groundBase()];
    bases.forEach(updateHeap);

    for (const flake of flakes) {
      updateFlake(flake, bases);
      drawCircle(flake.x, flake.y, flake.radius, 0.75);
    }

    for (const piece of pieces) {
      updatePiece(piece);
      drawCircle(piece.x, piece.y, piece.radius, 0.95);
    }

    pieces = pieces.filter(p => p.life > 0);

    if (ball) {
      ball.vx *= 0.8;
      ball.vy *= 0.8;
      drawCircle(mouse.x, mouse.y, ball.radius, 0.95);
    }

    requestAnimationFrame(frame);
  }

  window.addEventListener("pointermove", event => {
    if (ball) {
      ball.vx = event.clientX - mouse.x;
      ball.vy = event.clientY - mouse.y;
    }

    mouse.x = event.clientX;
    mouse.y = event.clientY;
  });

  window.addEventListener("pointerdown", event => {
    if (event.button !== 0 || event.target.closest("main")) {
      return;
    }

    event.preventDefault();
    mouse.x = event.clientX;
    mouse.y = event.clientY;
    ball = { radius: 6, vx: 0, vy: 0 };
  });

  window.addEventListener("pointerup", throwBall);
  window.addEventListener("pointercancel", throwBall);
  window.addEventListener("resize", resize);

  resize();
  frame();
})();