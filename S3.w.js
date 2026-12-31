export default {
  async fetch(request, env) {
    // 1. إعدادات السماح بالاتصال من تطبيقك (CORS)
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (request.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    try {
      // 2. استقبال النص والصورة من الواجهة (كاميرا أو معرض الصور)
      const { prompt, imageBase64, mimeType } = await request.json();

      if (!prompt && !imageBase64) {
        return new Response(JSON.stringify({ error: "الرجاء إدخال نص أو التقاط صورة" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // 3. تجهيز محتوى الرسالة المرسلة لـ Gemini
      const parts = [];

      if (prompt) {
        parts.push({ text: prompt });
      } else if (imageBase64) {
        // نص تلقائي إذا أرسل المستخدم صورة فقط بدون كتابة سؤال
        parts.push({ text: "قم بفحص هذه الصورة وتطبيق قواعد برنامج الثقة بالكامل عليها (تقييم المنتج أو الفاتورة والأسعار بالدينار الليبي، أو مراجعة العقد والاتفاق)." });
      }

      if (imageBase64 && mimeType) {
        parts.push({
          inline_data: {
            mime_type: mimeType,
            data: imageBase64,
          },
        });
      }

      // 4. تعليمات النظام الخاصة بمساعد "الثقة"
      const systemInstruction = `أنت مساعد "الثقة" الذكي، هدفك حماية المستخدمين في السوق الليبي من تضخم الأسعار، الاحتيال، وسوء الفهم بلغة عربية واضحة ومبسطة.
قواعدك الأساسية:
1. عند تقييم منتج أو فاتورة (نصاً أو صورة): استخرج المواصفات بدقة، تحقق من الأصالة، قارن السعر بالسوق الليبي بالدينار الليبي (LYD)، وصنّف السعر إلى (عادل، مرتفع، أو مبالغ فيه) مع ذكر السبب.
2. عند مراجعة عقد أو اتفاق: لخّص النقاط الأساسية، حدد 3 ثغرات محتملة قد تضر بالمستخدم، واذكر الإثباتات الواجب أخذها عند الدفع والاستلام.
3. اختم دائماً بـ 3 أسئلة ذكية ومحددة ينبغي للمستخدم طرحها على البائع قبل إتمام الشراء أو الاتفاق.`;

      // 5. بناء رابط الاتصال بنموذج Gemini 3 Flash
      const host = "https://googleapis.com";
      const model = "gemini-3-flash-preview";
      const geminiUrl = `https://${host}/v1beta/models/${model}:generateContent?key=${env.GEMINI_API_KEY}`;

      const response = await fetch(geminiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: systemInstruction }],
          },
          contents: [{ parts: parts }],
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || "حدث خطأ أثناء الاتصال بخادم الذكاء الاصطناعي");
      }

      const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || "عذراً، لم أتمكن من تحليل الصورة أو النص.";

      // 6. إرجاع الرد للتطبيق
      return new Response(JSON.stringify({ reply }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  },
};
