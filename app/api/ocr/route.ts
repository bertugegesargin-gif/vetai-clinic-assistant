import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { imageBase64, mimeType } = await request.json();

    if (!imageBase64) {
      return NextResponse.json(
        { error: "Görsel verisi bulunamadı." },
        { status: 400 }
      );
    }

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

    const visionModels = supportedModels.filter((m: any) => {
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
      visionModels.find((m: any) => m.name.includes("gemini-3.5-flash-lite")) ||
      visionModels.find((m: any) => m.name.includes("3.5-flash")) ||
      visionModels.find((m: any) => m.name.includes("flash-lite")) ||
      visionModels.find((m: any) => m.name.includes("flash")) ||
      visionModels[0];

    if (!selectedModel?.name) {
      return NextResponse.json(
        { error: "Görsel okuma destekleyen model bulunamadı." },
        { status: 500 }
      );
    }

    const ocrPrompt = `Sen bir veteriner laboratuvar cihazı ve biyokimya/hemogram çıktısı OCR okuyucususun.
Gönderilen fotoğrafta sol sütunda parametre adları, hemen sağında "Results" sütununda sayısal değerler bulunur.
HER PARAMETREYİ KENDİ YATAY SATIRINDAKİ "Results" DEĞERİYLE BİRE BİR EŞLEŞTİR. Satır kaydırması yapma, hiçbir satırı atlama.

Çıktıyı YALNIZCA geçerli bir JSON olarak ver, başka hiçbir açıklama veya markdown blok işareti yazma:
{
  "hemogram": "",
  "biochemistry": "ALB: ...\nGLOB: ...\nALB/GLOB: ...\nCREA: ...\nUREA: ...\nBUN: ...\nALT: ...\nAST: ...\nALP: ...\nGGT: ...\nIRON: ...\nGLU: ...\nTRIGLYCERIDES: ...\nCHOL: ...\nIBIL: ...\nTP: ...\nT-BIL: ...\nLDH: ...\nVLDL: ...\nLIP: ...\nPHOS: ...\nD-BIL: ..."
}

Kurallar:
- Her satırda parametrenin tam karşısındaki "Results" sayısını yaz (negatif sayılar dahil, örneğin -1, -5).
- "Normal Range" sütunundaki sayıları "Results" değeri sanıp karıştırma.
- Ondalık ayırıcı olarak nokta (.) kullan (örneğin 2.98, 44.40, 20.7).
- Fotoğrafta görünen tüm satırları eksiksiz yaz, olmayan değer uydurma.
- Hemogram tablosu varsa "hemogram" alanına, biyokimya tablosu varsa "biochemistry" alanına yaz; ilgili grupta veri yoksa boş string "" bırak.`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/${selectedModel.name}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: ocrPrompt },
                {
                  inlineData: {
                    mimeType: mimeType || "image/jpeg",
                    data: imageBase64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
          },
        }),
      }
    );

    const json = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: json.error?.message || "OCR sırasında hata oluştu." },
        { status: 500 }
      );
    }

    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const cleanedJson = rawText
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    let parsed: { hemogram?: string; biochemistry?: string } = {};
    try {
      parsed = JSON.parse(cleanedJson);
    } catch {
      parsed = { hemogram: "", biochemistry: cleanedJson };
    }

    return NextResponse.json({
      hemogram: parsed.hemogram || "",
      biochemistry: parsed.biochemistry || "",
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "OCR sunucu hatası." },
      { status: 500 }
    );
  }
}