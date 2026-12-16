// Per-user fixed-window limiter. Use after authMiddleware (needs req.user.id).
// Counts live in memory: they reset on restart and are not shared between instances.
export const userRateLimit = ({ max, windowMs }) => {
    const hits = new Map()

    return (req, res, next) => {
        const now = Date.now()
        for (const [id, entry] of hits) {
            if (entry.resetAt <= now) hits.delete(id)
        }

        const key = String(req.user.id)
        const entry = hits.get(key) || { count: 0, resetAt: now + windowMs }

        if (entry.count >= max) {
            const retryAfter = Math.ceil((entry.resetAt - now) / 1000)
            res.set('Retry-After', String(retryAfter))
            return res.status(429).json({
                success: false,
                message: `Summary limit reached. Try again in ${Math.ceil(retryAfter / 60)} minute(s).`
            })
        }

        entry.count++
        hits.set(key, entry)
        next()
    }
}
