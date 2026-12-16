import axios from "axios";
import History from '../model/History.js'

export const searchWikipedia = async (req, res, next) => {
    try {
        const { query } = req.body

        if (!query) return res.status(400).json({ success: false, message: 'Query Required' })

        const response = await axios.get('https://en.wikipedia.org/w/api.php', {
            headers: {
                'User-Agent': 'WikiSearchApp/1.0 (https://github.com/your-wiki-app; wiki-search-app@example.com)'
            },
            params: {
                action: 'query',
                list: 'search',
                srsearch: query,
                format: 'json',
                srlimit: 10
            }
        })
        const results = response.data?.query?.search || []

        if (req.user?.id) {
            await History.create({
                user: req.user.id,
                query,
                resultsCount: results.length
            })
        }
        res.json({ query, results })

    } catch (error) {
        next(error)

    }
}


export const getHistory = async(req,res,next)=>{
    try {
      console.log("req.user:", req.user);

    const list = await History.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    next(err);
  }
}


export const deleteHistoryItem = async (req, res, next) => {
  try {
    const item = await History.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'HISTORY NOT FOUND' });

    // Check against req.user.id (not _id)
    if (item.user.toString() !== req.user.id.toString()) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    await item.deleteOne();
    res.json({ message: 'Deleted' });
  } catch (error) {
    next(error);
  }
};




export const clearHistory = async (req, res, next) => {
  try {
    await History.deleteMany({ user: req.user.id });
    res.json({ message: 'All history cleared' });
  } catch (err) {
    next(err);
  }
};


export const summarizeResults = async (req, res, next) => {
  try {
    const { query, results } = req.body;
    if (!query || !Array.isArray(results) || results.length === 0)
      return res.status(400).json({ message: 'Query and results required' });

    const context = results
      .slice(0, 5)
      .map((r, i) => `${i + 1}. ${r.title}: ${r.snippet.replace(/<[^>]+>/g, '')}`)
      .join('\n');

    const prompt = `Summarize in 3-4 simple sentences what these Wikipedia results say about "${query}":\n${context}`;

    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL}:generateContent?key=${process.env.GEMINI_API_KEY}`,
      { contents: [{ parts: [{ text: prompt }] }] }
    );

    const summary = response.data?.candidates?.[0]?.content?.parts?.[0]?.text || 'No summary available';
    res.json({ summary });
  } catch (error) {
    next(error);
  }
};