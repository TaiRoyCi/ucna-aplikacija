export async function handler(event) {
  try {
    console.log("FUNCTION START");

    const body = JSON.parse(event.body || "{}");
    const images = body.images || [];

    console.log("BODY KEYS:", Object.keys(body));
    console.log("IMAGES COUNT:", images.length);
    console.log("HAS API KEY:", !!process.env.OPENAI_API_KEY);

    if (!images.length) {
      console.log("ERROR: Ni slik");
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Ni slik" })
      };
    }

    const prompt = `
Iz slik naredi kviz za otroka v 7. razredu.

Vrni SAMO veljaven JSON, brez dodatnega besedila.

Format:
{
  "subject": "ime predmeta",
  "questions": [
    {
      "question": "vprašanje",
      "answers": ["odgovor A", "odgovor B", "odgovor C", "odgovor D"],
      "correctIndex": 0,
      "keywords": ["ključna beseda"],
      "explanation": "kratka razlaga za 7. razred"
    }
  ]
}

Naredi 5 do 10 vprašanj.
Vprašanja naj bodo v slovenščini.
`;

    console.log("CALLING OPENAI...");

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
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

    console.log("OPENAI STATUS:", response.status);

    const data = await response.json();

    console.log("OPENAI DATA:", JSON.stringify(data).slice(0, 2000));

    if (!response.ok) {
      return {
        statusCode: 500,
        body: JSON.stringify({
          error: "OpenAI API napaka",
          status: response.status,
          details: data
        })
      };
    }

    let text = data.output_text;

    if (!text && data.output?.[0]?.content?.[0]?.text) {
      text = data.output[0].content[0].text;
    }

    console.log("TEXT EXISTS:", !!text);
    console.log("TEXT PREVIEW:", text ? text.slice(0, 500) : "NO TEXT");

    if (!text) {
      return {
        statusCode: 500,
        body: JSON.stringify({
          error: "OpenAI ni vrnil besedila",
          details: data
        })
      };
    }

    text = text
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    const parsed = JSON.parse(text);

    console.log("PARSED SUBJECT:", parsed.subject);
    console.log("PARSED QUESTIONS:", parsed.questions?.length);

    return {
      statusCode: 200,
      body: JSON.stringify(parsed)
    };

  } catch (err) {
    console.log("FUNCTION ERROR:", err.message);
    console.log("STACK:", err.stack);

    return {
      statusCode: 500,
      body: JSON.stringify({
        error: err.message
      })
    };
  }
}
