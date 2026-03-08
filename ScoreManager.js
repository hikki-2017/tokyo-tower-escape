export class ScoreManager {
    constructor() {
        this.storageKey = 'neon_city_scores';
    }

    saveScore(name, distance) {
        const scores = this.getTopScores();
        scores.push({ name, distance: Math.floor(distance), date: new Date().toISOString() });
        // Sort descending
        scores.sort((a, b) => b.distance - a.distance);
        // Keep top 5
        const top5 = scores.slice(0, 5);
        localStorage.setItem(this.storageKey, JSON.stringify(top5));
        return top5;
    }

    getTopScores() {
        const data = localStorage.getItem(this.storageKey);
        return data ? JSON.parse(data) : [];
    }
}
