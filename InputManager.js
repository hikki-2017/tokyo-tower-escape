export class InputManager {
  constructor() {
    this.cursor = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    this.isDashing = false;
    this.isSlowing = false;
    this.listeners = {};

    // Activity tracking
    this.activityLevel = 0;
    this.lastCursorX = this.cursor.x;
    this.lastCursorY = this.cursor.y;

    this.init();
  }

  init() {
    window.addEventListener('mousemove', (e) => {
      this.cursor.x = e.clientX;
      this.cursor.y = e.clientY;
      this.emit('MOVE', this.cursor);
      // Resume Audio Context on first interaction
      if (this.game && this.game.audio.ctx.state === 'suspended') {
        this.game.audio.ctx.resume();
      }
    });

    const startHandler = () => {
      this.isDashing = true;
      this.emit('DASH_START');
      // Resume Audio Context
      if (this.game && this.game.audio.ctx.state === 'suspended') {
        this.game.audio.ctx.resume();
      }
    };

    window.addEventListener('mousedown', startHandler);

    // Touch support for mobile/tablets
    window.addEventListener('touchstart', (e) => {
      e.preventDefault(); // Prevent scrolling
      startHandler();
    }, { passive: false });

    window.addEventListener('mouseup', () => {
      this.isDashing = false;
      this.emit('DASH_END');
    });

    window.addEventListener('touchend', () => {
      this.isDashing = false;
      this.emit('DASH_END');
    });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        this.isDashing = true;
        this.emit('DASH_START');
      }
      if (e.key === 'Shift') {
        this.isSlowing = true;
        this.emit('SLOW_START');
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') {
        this.isDashing = false;
        this.emit('DASH_END');
      }
      if (e.key === 'Shift') {
        this.isSlowing = false;
        this.emit('SLOW_END');
      }
    });

    // Expose for external testing/AirLink injection
    window.inputManager = this;
  }

  on(event, callback) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  emit(event, data) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(callback => callback(data));
    }
  }

  getCursor() {
    return this.cursor;
  }

  // New method for velocity tracking
  update(dt) {
    // Calculate distance moved since last frame
    const dx = this.cursor.x - (this.lastCursorX || this.cursor.x);
    const dy = this.cursor.y - (this.lastCursorY || this.cursor.y);
    const dist = Math.sqrt(dx * dx + dy * dy);

    this.lastCursorX = this.cursor.x;
    this.lastCursorY = this.cursor.y;

    // Instant velocity (pixels per second)
    const instantVelocity = dist / dt;

    // Smoothing (Exponential Moving Average) for less jitter
    // activityLevel: 0.0 to 1.0 (normalized)
    // Assume 1000 px/s is "max speed" waving (Easier to reach)
    const normalizedVelocity = Math.min(1.0, instantVelocity / 1000);

    // Decay slowly if stopped, rise quickly if moving
    if (normalizedVelocity > this.activityLevel) {
      this.activityLevel = this.activityLevel * 0.8 + normalizedVelocity * 0.2;
    } else {
      this.activityLevel = this.activityLevel * 0.95 + normalizedVelocity * 0.05;
    }
  }
}
