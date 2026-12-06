import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const {
      species,
      breed,
      age,
      weight,
      temperature,
      sex,
      complaint,
      anamnesis,
      exam,
      hemogram,
      biochemistry,
      xrayReport,
      knowledgeItems,
    } = data;

    // 1. AŞAMA: KESİN KURAL MOTORU (Deterministik)
    const text = `${hemogram ?? ""}\n${biochemistry ?? ""}`.toUpperCase();

    const hasPLTLow =
      text.includes("PLT") &&
      /PLT[:\s]+([0-9.]+)/i.test(text) &&
      Number(text.match(/PLT[:\s]+([0-9.]+)/i)?.[1]) < 100;
    const hasHGBLow =
      text.includes("HGB") &&
      /HGB[:\s]+([0-9.]+)/i.test(text) &&
      Number(text.match(/HGB[:\s]+([0-9.]+)/i)?.[1]) < 9;
    const hasHCTLow =
      text.includes("HCT") &&
      /HCT[:\s]+([0-9.]+)/i.test(text) &&
      Number(text.match(/HCT[:\s]+([0-9.]+)/i)?.[1]) < 30;
    const hasCKHigh =
      text.includes("CK") &&
      /CK[:\s]+([0-9.]+)/i.test(text) &&
      Number(text.match(/CK[:\s]+([0-9.]+)/i)?.[1]) > 315;
    const hasALTHigh =
      text.includes("ALT") &&
      /ALT[:\s]+([0-9.]+)/i.test(text) &&
      Number(text.match(/ALT[:\s]+([0-9.]+)/i)?.[1]) > 145;
    const hasASTHigh =
      text.includes("AST") &&
      /AST[:\s]+([0-9.]+)/i.test(text) &&
      Number(text.match(/AST[:\s]+([0-9.]+)/i)?.[1]) > 48;

    const critical: string[] = [];
    if (hasPLTLow) critical.push("- Düşük PLT / trombositopeni");
    if (hasHGBLow) critical.push("- Düşük HGB / anemi bulgusu");
    if (hasHCTLow) critical.push("- Düşük HCT / anemi veya hemodilüsyon");
    if (hasCKHigh) critical.push("- Yüksek CK / kas hasarı şüphesi");
    if (hasALTHigh) critical.push("- Yüksek ALT / hepatoselüler hasar şüphesi");
    if (hasASTHigh) critical.push("- Yüksek AST / kas veya karaciğer kaynaklı yükselme");

    const riskCount = critical.length;
    const urgency =
      riskCount >= 5
        ? "YÜKSEK"
        : riskCount >= 3
          ? "ORTA-YÜKSEK"
          : riskCount >= 1
            ? "ORTA"
            : "DÜŞÜK";

    // 2. AŞAMA: GEMINI API BAĞLANTISI
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { result: "GEMINI_API_KEY bulunamadı. .env.local dosyasını kontrol et." },
        { status: 500 }
      );
    }

    const formattedKnowledge =
      Array.isArray(knowledgeItems) && knowledgeItems.length > 0
        ? knowledgeItems
            .slice(0, 15)
            .map((item: any, idx: number) => {
              const typeLabel =
                item.category === "library" ? "Makale Kütüphanesi" : "Klinik Bilgi Tabanı";
              return `[${idx + 1}] (${typeLabel} • Tür: ${item.species || "Genel"}) ${
                item.title || "Başlıksız Not"
              }: ${item.content || ""}`;
            })
            .join("\n\n")
        : "Kayıtlı özel bilgi tabanı veya makale notu bulunmuyor.";

    const systemInstruction = `Sen VetLabAI klinik karar destek motorusun. Laboratuvar bulgularına, hastanın anamnezine ve varsa kliniğin Bilgi Tabanı / Makale Kütüphanesi notlarına dayanarak profesyonel, net ve yapılandırılmış bir klinik rapor yaz.
Kliniğin kendi Bilgi Tabanı veya Makale Kütüphanesi notlarında mevcut vakayla ilgili bulgu, ayırıcı tanı veya yaklaşım varsa bunları klinik değerlendirmeye entegre et.
Kesin tanı koyma, hekim karar destek niteliğinde yaz. Yalnızca Markdown formatı kullan.`;

    const patientInfo = `Tür: ${species ?? "-"}, Irk: ${breed ?? "-"}, Yaş: ${age ?? "-"}, Cinsiyet: ${sex ?? "-"}, Kilo: ${weight ?? "-"}kg, Ateş: ${temperature ?? "-"}`;
    const clinicalData = `Şikayet: ${complaint ?? "-"}\nAnamnez: ${anamnesis ?? "-"}\nFizik Muayene: ${exam ?? "-"}\nRöntgen Raporu: ${xrayReport ?? "-"}`;
    const calculatedFindings = `Algoritmanın Tespit Ettiği Kritik Bulgular:\n${critical.length ? critical.join("\n") : "Kritik sapma saptanmadı."}\nAciliyet Seviyesi: ${urgency}`;

    const prompt = `${systemInstruction}

HASTA BİLGİLERİ:
${patientInfo}

KLİNİK HİKAYE VE GÖRÜNTÜLEME:
${clinicalData}

LABORATUVAR ANALİZİ:
${calculatedFindings}

Hemogram:
${hemogram ?? "-"}

Biyokimya:
${biochemistry ?? "-"}

KLİNİK BİLGİ TABANI VE MAKALE KÜTÜPHANESİ KAYNAKLARI:
${formattedKnowledge}`;

    const modelsRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
    );
    const modelsJson = await modelsRes.json();

    if (!modelsRes.ok) {
      console.error("Gemini Model Listesi Hatası:", modelsJson);
      return NextResponse.json(
        {
          result: `Gemini API Hatası: ${modelsJson.error?.message || "API anahtarı doğrulanamadı."}`,
        },
        { status: 500 }
      );
    }

    const supportedModels = (modelsJson.models || []).filter(
      (m: any) =>
        Array.isArray(m.supportedGenerationMethods) &&
        m.supportedGenerationMethods.includes("generateContent")
    );

    const textModels = supportedModels.filter((m: any) => {
      const name = String(m.name || "").toLowerCase();
      return (
        !name.includes("tts") &&
        !name.includes("audio") &&
        !name.includes("image") &&
        !name.includes("imagen") &&
        !name.includes("veo") &&
        !name.includes("embedding") &&
        !name.includes("live")
      );
    });

    const selectedModel =
      textModels.find((m: any) => m.name.includes("gemini-3.5-flash-lite")) ||
      textModels.find((m: any) => m.name.includes("3.5-flash")) ||
      textModels.find((m: any) => m.name.includes("flash-lite")) ||
      textModels.find((m: any) => m.name.includes("flash")) ||
      textModels[0];

    if (!selectedModel?.name) {
      return NextResponse.json(
        {
          result: "Gemini API Hatası: Bu anahtar için desteklenen metin modeli bulunamadı.",
        },
        { status: 500 }
      );
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/${selectedModel.name}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.3,
          },
        }),
      }
    );

    const json = await response.json();

    if (!response.ok) {
      console.error("Gemini API Hatası:", json);
      return NextResponse.json(
        {
          result: `Gemini API Hatası (${selectedModel.name}): ${json.error?.message || "Bilinmeyen hata"}`,
        },
        { status: 500 }
      );
    }

    const responseText =
      json.candidates?.[0]?.content?.parts?.[0]?.text ?? "Rapor metni üretilemedi.";
    return NextResponse.json({ result: responseText });
  } catch (error: any) {
    console.error("Sunucu Hatası:", error);
    return NextResponse.json(
      { result: `Analiz hatası: ${error.message || "Bilinmeyen bir hata oluştu."}` },
      { status: 500 }
    );
  }
}