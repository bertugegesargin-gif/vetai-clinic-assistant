import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const {
      chunkText,
      pageImages,
      category,
      fileName,
      pageRangeLabel,
      previousNotes,
      previousPageTail,
      mode,
    } = await request.json();

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY bulunamadı." },
        { status: 500 }
      );
    }

    const modelsRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
    );
    const modelsJson = await modelsRes.json();

    if (!modelsRes.ok) {
      return NextResponse.json(
        { error: modelsJson.error?.message || "Model listesi alınamadı." },
        { status: 500 }
      );
    }

    const supportedModels = (modelsJson.models || []).filter(
      (m: any) =>
        Array.isArray(m.supportedGenerationMethods) &&
        m.supportedGenerationMethods.includes("generateContent")
    );

    const multimodalModels = supportedModels.filter((m: any) => {
      const name = String(m.name || "").toLowerCase();
      return (
        !name.includes("tts") &&
        !name.includes("audio") &&
        !name.includes("imagen") &&
        !name.includes("veo") &&
        !name.includes("embedding") &&
        !name.includes("live")
      );
    });

    const selectedModel =
      multimodalModels.find((m: any) => m.name.includes("gemini-3.5-flash-lite")) ||
      multimodalModels.find((m: any) => m.name.includes("3.5-flash")) ||
      multimodalModels.find((m: any) => m.name.includes("flash-lite")) ||
      multimodalModels.find((m: any) => m.name.includes("flash")) ||
      multimodalModels[0];

    if (!selectedModel?.name) {
      return NextResponse.json(
        { error: "Uygun Gemini modeli bulunamadı." },
        { status: 500 }
      );
    }

    // Genel makale özeti modu (yalnızca kaynak makaleler için)
    if (mode === "summary") {
      if (!previousNotes || String(previousNotes).trim().length === 0) {
        return NextResponse.json({ summary: "" });
      }

      const summaryPrompt = `Sen bir veteriner hekimlik klinik bilgi asistanısın.
Aşağıda "${fileName || "Makale"}" dosyasından çıkarılan sayfa blok notları yer alıyor.
Bu notların en altına eklenecek, makalenin ana bulgularını, ayırıcı tanılarını ve klinik yaklaşımını toparlayan kısa ve net bir "Genel Makale Özeti" yaz.

Çıktıyı YALNIZCA geçerli JSON olarak ver, başka açıklama veya \`\`\`json işareti yazma:
{
  "summary": "3-5 cümlelik veya kısa maddeli, net Türkçe genel makale özeti"
}

Kurallar:
- Notlarda olmayan bilgiyi uydurma.
- Tekrarlara girmeden bütüncül bir klinik özet çıkar.

BLOK NOTLARI:
${String(previousNotes).slice(0, 28000)}`;

      const sumRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/${selectedModel.name}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: summaryPrompt }] }],
            generationConfig: { temperature: 0.2 },
          }),
        }
      );

      const sumJson = await sumRes.json();
      if (!sumRes.ok) {
        return NextResponse.json(
          { error: sumJson.error?.message || "Genel özet oluşturulamadı." },
          { status: 500 }
        );
      }

      const rawSummaryText =
        sumJson.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      const cleanedSummary = rawSummaryText
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();

      try {
        const parsedSummary = JSON.parse(cleanedSummary);
        return NextResponse.json({ summary: parsedSummary.summary || cleanedSummary });
      } catch {
        return NextResponse.json({ summary: cleanedSummary });
      }
    }

    // Normal sayfa bloğu tarama modu
    const hasText = typeof chunkText === "string" && chunkText.trim().length > 0;
    const hasImages = Array.isArray(pageImages) && pageImages.length > 0;

    if (!hasText && !hasImages) {
      return NextResponse.json(
        { error: "Taranacak sayfa verisi bulunamadı." },
        { status: 400 }
      );
    }

    const sourceTypeLabel =
      category === "library" ? "kaynak makale" : "kaynak kitap / ders notu";

    const prompt = `Sen bir veteriner hekimlik klinik bilgi tarama asistanısın.
Dosya: ${fileName || "PDF"} (${sourceTypeLabel})
Taranan Aralık: ${pageRangeLabel || "Sayfa bloğu"}

Bir önceki bloğun son sayfa metni (önceki sayfada yarım kalan bir konu/hastalık varsa takip etmek için):
${previousPageTail ? String(previousPageTail).slice(-1800) : "Yok."}

Önceki bloklardan çıkarılan notların son kısmı (tekrara düşmemek için referans):
${previousNotes ? String(previousNotes).slice(-1500) : "Henüz yok."}

Bu sayfa bloğunu tara ve veteriner klinik karar destek sisteminde kullanılmak üzere yoğunlaştırılmış, net klinik notlar çıkar.
İçindekiler, kapak, kaynakça/künye veya klinik değeri olmayan tekrarları atla; hastalıklar, semptomlar, laboratuvar/görüntüleme bulguları, ayırıcı tanılar ve klinik yaklaşımlara odaklan.

Çıktıyı YALNIZCA geçerli JSON olarak ver, başka açıklama veya \`\`\`json işareti yazma:
{
  "title": "Bu bölümün/kaynağın net konu başlığı",
  "species": "Kedi veya Köpek veya Genel",
  "tags": "ilgili 2-5 klinik etiket (virgülle ayrılmış)",
  "notes": "Bu sayfa bloğundan çıkarılan maddeli veya paragraflı net klinik notlar"
}

Kurallar:
- Önceki blokta devam eden bir hastalık veya konu varsa aynı başlık altında kaldığı yerden tamamla, baştan tekrar anlatma.
- Metinde veya görsellerde olmayan bilgiyi uydurma.
- Kısa, öz ve klinik açıdan doğrudan kullanılabilir yaz.`;

    const parts: any[] = [{ text: prompt }];

    if (hasText) {
      parts.push({
        text: `SAYFA METİNLERİ:\n${String(chunkText).slice(0, 28000)}`,
      });
    }

    if (hasImages) {
      for (const img of pageImages.slice(0, 6)) {
        if (img?.base64) {
          parts.push({
            inlineData: {
              mimeType: img.mimeType || "image/jpeg",
              data: img.base64,
            },
          });
        }
      }
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/${selectedModel.name}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            temperature: 0.2,
          },
        }),
      }
    );

    const json = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: json.error?.message || "Sayfa bloğu taranırken hata oluştu." },
        { status: 500 }
      );
    }

    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const cleaned = rawText
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    let parsed: {
      title?: string;
      species?: string;
      tags?: string;
      notes?: string;
    } = {};

    try {
      parsed = JSON.parse(cleaned);
    } catch {
      parsed = {
        title: "",
        species: "Genel",
        tags: "",
        notes: cleaned,
      };
    }

    return NextResponse.json({
      title: parsed.title || "",
      species: parsed.species || "Genel",
      tags: parsed.tags || "",
      notes: parsed.notes || "",
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "PDF tarama sunucu hatası." },
      { status: 500 }
    );
  }
}