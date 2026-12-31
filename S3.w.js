export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization",
        },
      });
    }

    if (request.method !== "POST") {
      return new Response("تطبيق الثقة يعمل بنجاح!", { status: 200 });
    }

    try {
      const body = await request.json();
      const { prompt, imageBase64, mimeType, accessCode } = body;

      if (env.ACCESS_CODE && accessCode !== env.ACCESS_CODE) {
        return new Response(JSON.stringify({ error: "رمز التفعيل غير صحيح" }), {
          status: 401,
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
        });
      }

      const systemInstruction = `أنت المساعد الذكي لبرنامج "الثقة"، مهمتك حماية المستهلك في السوق الليبي من الغلاء، الغش، وسوء الفهم، بلغة عربية واضحة وبسيطة.
قواعد العمل:
1. تقييم المنتجات والأسعار (بالدينار الليبي): استخرج المواصفات، تحقق من الأصالة (مقلد/مجدد/أصلي)، قارن السعر بالسوق الليبي وصنفه إلى: (سعر عادل / مرتفع قليلاً / مبالغ فيه) مع السبب.
2. مراجعة الفواتير والاتفاقات: لخّص النقاط الأساسية (الإجمالي، طريقة الدفع كاش أو صك أو بطاقة، الضمان)، وحدد أهم (3 ثغرات محتملة)، واذكر الإثباتات المطلوبة عند الدفع والاستلام.
3. الأسئلة الذكية: زوّد المستخدم دائماً بـ (3 أسئلة ذكية) يطرحها على البائع قبل الشراء.
4. الكاميرا والبث المباشر:
- في الصور الثابتة: حلل الفاتورة أو المنتج بدقة عالية، واطلب إعادة التصوير إذا كانت غير واضحة.
- في وضع البث المباشر/الصوتي: اجعل ردك قصيراً ومباشراً ومناسباً للاستماع الصوتي، ووجّه المستخدم لتقريب الكاميرا من السعر أو التفاصيل.`;

      const parts = [];
      if (prompt) {
        parts.push({ text: prompt });
      } else if (imageBase64) {
        parts.push({ text: "افحص هذه الصورة وفق قواعد برنامج الثقة بالكامل." });
      }

      if (imageBase64 && mimeType) {
        parts.push({
          inline_data: {
            mime_type: mimeType,
            data: imageBase64,
          },
        });
      }
const host = googleapis.com";
const path = "/v1beta/models/gemini-2.5-flash:generateContent";
const geminiUrl = "https://" + host + path + "?key=" + env.GEMINI_API_KEY;
      


      const response = await fetch(geminiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemInstruction }] },
          contents: [{ parts: parts }],
        }),
      });

      const data = await response.json();
      const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || "عذراً، لم أتمكن من قراءة الرد. تأكد من المفتاح أو جودة الإنترنت.";

      return new Response(JSON.stringify({ reply }), {
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      });

    } catch (error) {
      return new Response(JSON.stringify({ error: "حدث خطأ في الخادم: " + error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      });
    }
  },
};
