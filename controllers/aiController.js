const axios = require("axios");
const FormData = require("form-data");
const schemes = require("../data/schemes.json");

const detectLanguageFromMessage = (message) => {
  if (/[\u0900-\u097F]/.test(message)) return "hin";
  if (/[\u0C80-\u0CFF]/.test(message)) return "kan";
  return "eng";
};

const findSchemeMatch = (message) => {
  const text = message.toLowerCase();
  return schemes.find((scheme) =>
    scheme.keywords.some((keyword) => text.includes(keyword))
  );
};

const isFormQuery = (message) => {
  const text = message.toLowerCase();
  const formKeywords = ["apply", "how to", "form", "application", "register", "enroll", "join"];
  return formKeywords.some((keyword) => text.includes(keyword));
};

const buildSchemeReply = (scheme, language, isForm) => {
  if (!scheme) return null;
  if (isForm && scheme.formSteps) {
    const steps = scheme.formSteps[language] || scheme.formSteps.eng;
    return `Hey there! Here's how to apply for ${scheme.name}:\n\n${steps.join('\n\n')}`;
  }
  const texts = {
    eng: scheme.description,
    hin: scheme.description_hin || scheme.description,
    kan: scheme.description_kan || scheme.description,
  };
  return `Hey there! ${texts[language]}`;
};

const processMessage = async (message) => {
  const language = detectLanguageFromMessage(message);
  const schemeMatch = findSchemeMatch(message);
  const isForm = isFormQuery(message);

  if (schemeMatch) {
    return buildSchemeReply(schemeMatch, language, isForm);
  }

  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OpenAI API key is missing");
  }

  const response = await axios.post(
    "https://api.openai.com/v1/chat/completions",
    {
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content:
            "You are a friendly village helper. Talk like you're chatting with a neighbor in the village. Use simple words, no big technical terms. Help people understand government schemes easily. Always reply in the same language the person uses - English, Hindi, or Kannada. Be warm and helpful, like a friend.",
        },
        { role: "user", content: message },
      ],
      max_tokens: 220,
      temperature: 0.7,
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
    }
  );

  return response.data.choices?.[0]?.message?.content || "Sorry, I could not generate a response.";
};

const transcribeAudio = async (file) => {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OpenAI API key is missing");
  }

  const form = new FormData();
  form.append("file", file.buffer, {
    filename: file.originalname || "audio.wav",
    contentType: file.mimetype || "audio/wav",
  });
  form.append("model", "whisper-1");

  const response = await axios.post(
    "https://api.openai.com/v1/audio/transcriptions",
    form,
    {
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        ...form.getHeaders(),
      },
    }
  );

  return response.data?.text;
};

exports.handleAI = async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    const reply = await processMessage(message);
    res.json({ reply });
  } catch (error) {
    console.error(error?.response?.data || error.message || error);
    if (error.message === "OpenAI API key is missing") {
      return res.status(500).json({ error: error.message });
    }
    res.status(500).json({ error: "AI error" });
  }
};

exports.handleVoice = async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: "Audio file is required" });
    }

    const message = await transcribeAudio(file);
    if (!message) {
      return res.status(500).json({ error: "Audio transcription failed" });
    }

    const reply = await processMessage(message);
    res.json({ reply, transcription: message });
  } catch (error) {
    console.error(error?.response?.data || error.message || error);
    if (error.message === "OpenAI API key is missing") {
      return res.status(500).json({ error: error.message });
    }
    res.status(500).json({ error: "AI error" });
  }
};
