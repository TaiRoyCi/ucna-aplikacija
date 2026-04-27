export async function handler(event) {
  try {
    const body = JSON.parse(event.body);

    const images = body.images || [];

    if (!images.length) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Ni slik" })
      };
    }

    const prompt = `
Iz teh slik naredi vprašanja za 7. razred.

Vrni JSON v obliki:

{
  "subject": "ime predmeta",
  "questions": [
    {
      "question": "vprašanje",
      "answers": ["a","b","c","d"],
      "correctIndex": 0,
      "keywords": ["ključne besede"],
      "explanation": "kratka razlaga"
    }
  ]
}

Naj bo 5-10 vprašanj.
`;

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4.1",
        input: [
          {
            role: "user",
            content: [
              { type: "input_text", text: prompt },
              ...images.map(img => ({
                type: "input_image",
                image_url: img
              }))
            ]
          }
        ]
      })
    });

    const data = await response.json();

    const text = data.output[0].content[0].text;

    return {
      statusCode: 200,
      body: text
    };

  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message })
    };
  }
}