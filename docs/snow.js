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

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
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

  function updateFlake(flake) {
    const dx = flake.x - mouse.x;
    const dy = flake.y - mouse.y;
    const distance = Math.hypot(dx, dy);

    if (ball && distance < ball.radius + 45) {
      ball.radius = Math.min(32, ball.radius + 0.5);
      Object.assign(flake, createFlake(-10));
      return;
    }

    if (!ball && distance < 80) {
      flake.push += (dx / (distance || 1)) * 0.5;
    }

    flake.push *= 0.95;
    flake.phase += 0.02;
    flake.x += flake.push + Math.sin(flake.phase) * 0.3;
    flake.y += flake.speed;

    if (flake.y > canvas.height + 5) {
      Object.assign(flake, createFlake(-10));
    }

    flake.x = (flake.x + canvas.width) % canvas.width;
  }

  function throwBall() {
    if (!ball) {
      return;
    }

    pieces.push({ x: mouse.x, y: mouse.y, vx: ball.vx, vy: ball.vy, radius: ball.radius, big: true, life: 45 });
    ball = null;
  }

  function burst(piece) {
    for (let i = 0; i < 24; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 4;
      pieces.push({
        x: piece.x, y: piece.y,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        radius: 1 + Math.random() * 3, big: false, life: 40
      });
    }
  }

  function updatePiece(piece) {
    piece.x += piece.vx;
    piece.y += piece.vy;
    piece.vy += 0.3;
    piece.life--;

    const hitEdge = piece.x < 0 || piece.x > canvas.width || piece.y > canvas.height;

    if (piece.big && (hitEdge || piece.life === 0)) {
      piece.life = 0;
      piece.x = Math.max(0, Math.min(canvas.width, piece.x));
      piece.y = Math.min(canvas.height, piece.y);
      burst(piece);
    }
  }

  function frame() {
    context.clearRect(0, 0, canvas.width, canvas.height);

    for (const flake of flakes) {
      updateFlake(flake);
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
