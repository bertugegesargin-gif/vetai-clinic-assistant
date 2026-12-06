"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type SpeciesKey = "kedi" | "kopek";
type Range = { min: number; max: number };
type RangeTable = Record<string, Range>;
type AbnormalRow = [string, number, string, string, string];

type KnowledgeItem = {
  id: string;
  user_id: string;
  category: "knowledge" | "library" | string;
  species: string;
  title: string;
  tags: string | null;
  content: string;
  created_at: string;
};

const referenceRanges: Record<SpeciesKey, RangeTable> = {
  kedi: {
    WBC: { min: 5.5, max: 19.5 },
    Neu: { min: 2.5, max: 12.5 },
    Lym: { min: 1.5, max: 7.0 },
    Mon: { min: 0.0, max: 0.9 },
    Eos: { min: 0.0, max: 1.5 },
    Bas: { min: 0.0, max: 0.2 },
    NeuPct: { min: 35, max: 75 },
    LymPct: { min: 20, max: 55 },
    MonPct: { min: 1, max: 4 },
    EosPct: { min: 2, max: 12 },
    BasPct: { min: 0, max: 1 },
    RBC: { min: 5.0, max: 10.0 },
    HGB: { min: 8.0, max: 15.0 },
    HCT: { min: 24, max: 45 },
    MCV: { min: 39, max: 55 },
    MCH: { min: 12.5, max: 17.5 },
    MCHC: { min: 30, max: 36 },
    RDW: { min: 14, max: 18 },
    RDW_SD: { min: 29, max: 45 },
    PLT: { min: 180, max: 550 },
    MPV: { min: 8, max: 15 },
    PDW: { min: 9, max: 17 },
    PCT: { min: 0.15, max: 0.6 },
    RET: { min: 10, max: 60 },
    RET_PCT: { min: 0.2, max: 1.6 },
    ALB: { min: 2.2, max: 3.9 },
    TP: { min: 5.7, max: 8.0 },
    GLOB: { min: 2.8, max: 5.1 },
    ALB_GLOB: { min: 0.6, max: 1.5 },
    GLU: { min: 70, max: 150 },
    BUN: { min: 16, max: 36 },
    UREA: { min: 30, max: 75 },
    CREA: { min: 0.8, max: 2.4 },
    ALT: { min: 10, max: 145 },
    AST: { min: 0, max: 48 },
    ALP: { min: 0, max: 90 },
    GGT: { min: 0, max: 10 },
    CK: { min: 0, max: 315 },
    LDH: { min: 40, max: 280 },
    Ca: { min: 8.2, max: 11.8 },
    P: { min: 2.5, max: 6.8 },
    Mg: { min: 1.7, max: 2.6 },
    Na: { min: 147, max: 156 },
    K: { min: 3.5, max: 5.8 },
    Cl: { min: 115, max: 126 },
    IRON: { min: 68, max: 215 },
    T_BIL: { min: 0.0, max: 0.4 },
    D_BIL: { min: 0.0, max: 0.2 },
    IBIL: { min: 0.0, max: 0.3 },
    CHOL: { min: 75, max: 220 },
    TRIG: { min: 20, max: 115 },
    VLDL: { min: 4, max: 25 },
    AMY: { min: 500, max: 1500 },
    LIP: { min: 0, max: 200 },
    NH3: { min: 0, max: 95 },
    FRUCT: { min: 190, max: 340 },
    LAC: { min: 0.5, max: 2.5 },
  },
  kopek: {
    WBC: { min: 6.0, max: 17.0 },
    Neu: { min: 3.0, max: 11.5 },
    Lym: { min: 1.0, max: 4.8 },
    Mon: { min: 0.2, max: 1.4 },
    Eos: { min: 0.1, max: 1.2 },
    Bas: { min: 0.0, max: 0.2 },
    NeuPct: { min: 60, max: 77 },
    LymPct: { min: 12, max: 30 },
    MonPct: { min: 3, max: 10 },
    EosPct: { min: 2, max: 10 },
    BasPct: { min: 0, max: 1 },
    RBC: { min: 5.5, max: 8.5 },
    HGB: { min: 12.0, max: 18.0 },
    HCT: { min: 37, max: 55 },
    MCV: { min: 60, max: 77 },
    MCH: { min: 19, max: 24 },
    MCHC: { min: 32, max: 36 },
    RDW: { min: 11, max: 15 },
    RDW_SD: { min: 32, max: 48 },
    PLT: { min: 200, max: 500 },
    MPV: { min: 7, max: 12 },
    PDW: { min: 9, max: 17 },
    PCT: { min: 0.15, max: 0.5 },
    RET: { min: 10, max: 110 },
    RET_PCT: { min: 0.2, max: 1.5 },
    ALB: { min: 2.3, max: 4.0 },
    TP: { min: 5.2, max: 8.2 },
    GLOB: { min: 2.3, max: 5.2 },
    ALB_GLOB: { min: 0.6, max: 1.5 },
    GLU: { min: 70, max: 120 },
    BUN: { min: 7, max: 27 },
    UREA: { min: 15, max: 58 },
    CREA: { min: 0.5, max: 1.8 },
    ALT: { min: 10, max: 125 },
    AST: { min: 0, max: 50 },
    ALP: { min: 20, max: 150 },
    GGT: { min: 0, max: 12 },
    CK: { min: 10, max: 200 },
    LDH: { min: 40, max: 350 },
    Ca: { min: 9.0, max: 11.7 },
    P: { min: 2.5, max: 6.0 },
    Mg: { min: 1.7, max: 2.5 },
    Na: { min: 141, max: 152 },
    K: { min: 3.6, max: 5.5 },
    Cl: { min: 105, max: 118 },
    IRON: { min: 80, max: 240 },
    T_BIL: { min: 0.0, max: 0.3 },
    D_BIL: { min: 0.0, max: 0.15 },
    IBIL: { min: 0.0, max: 0.25 },
    CHOL: { min: 110, max: 320 },
    TRIG: { min: 25, max: 135 },
    VLDL: { min: 5, max: 30 },
    AMY: { min: 300, max: 1100 },
    LIP: { min: 0, max: 180 },
    NH3: { min: 0, max: 90 },
    FRUCT: { min: 200, max: 375 },
    LAC: { min: 0.5, max: 2.5 },
  },
};

function cleanDisplayText(raw: string) {
  return raw
    .replace(/\*\*\*/g, "")
    .replace(/\*\*/g, "")
    .replace(/\*/g, "")
    .replace(/\$/g, "")
    .replace(/~/g, " ")
    .replace(/\\circ/g, "°")
    .replace(/\\times/g, "×")
    .replace(/\\mu/g, "µ")
    .replace(/\\text\{([^}]+)\}/g, "$1")
    .replace(/\^\{([^}]+)\}/g, "$1")
    .replace(/\^([0-9]+)/g, "$1")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function toLocalDateInputString(rawDate: any): string {
  if (!rawDate) return "";
  const d = new Date(rawDate);
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [patientName, setPatientName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [species, setSpecies] = useState("");
  const [breed, setBreed] = useState("");
  const [age, setAge] = useState("");
  const [weight, setWeight] = useState("");
  const [temperature, setTemperature] = useState("");
  const [sex, setSex] = useState("");
  const [complaint, setComplaint] = useState("");
  const [anamnesis, setAnamnesis] = useState("");
  const [exam, setExam] = useState("");
  const [hemogram, setHemogram] = useState("");
  const [biochemistry, setBiochemistry] = useState("");
  const [xrayReport, setXrayReport] = useState("");
  const [result, setResult] = useState("");
  const [clinicName, setClinicName] = useState("");
  const [doctorName, setDoctorName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [savedCases, setSavedCases] = useState<any[]>([]);
  const [caseSearch, setCaseSearch] = useState("");
  const [caseSpeciesFilter, setCaseSpeciesFilter] = useState<string>("all");
  const [caseDateFilter, setCaseDateFilter] = useState<string>("");
  const [activePanel, setActivePanel] = useState("new-case");

  const [knowledgeItems, setKnowledgeItems] = useState<KnowledgeItem[]>([]);
  const [itemTitle, setItemTitle] = useState("");
  const [itemSpecies, setItemSpecies] = useState("Genel");
  const [itemTags, setItemTags] = useState("");
  const [itemContent, setItemContent] = useState("");
  const [savingKnowledge, setSavingKnowledge] = useState(false);
  const [expandedKnowledgeId, setExpandedKnowledgeId] = useState<string | null>(null);
  const [knowledgeSearch, setKnowledgeSearch] = useState("");
  const [knowledgeSpeciesFilter, setKnowledgeSpeciesFilter] = useState<string>("all");

  const [scanningPdf, setScanningPdf] = useState(false);
  const [scanStatus, setScanStatus] = useState("");
  const [scanProgress, setScanProgress] = useState(0);
  const [sourceFileName, setSourceFileName] = useState("");
  const stopScanRef = useRef(false);

  const menuItems = [
    { id: "new-case", label: "Yeni Vaka" },
    { id: "history", label: "Geçmiş Vakalar" },
    { id: "knowledge", label: "Kaynak Kitaplar" },
    { id: "library", label: "Kaynak Makaleler" },
    { id: "settings", label: "Ayarlar" },
  ];

  useEffect(() => {
    document.title = "VetLabAI - Klinik Karar Destek Raporu";
  }, []);

  useEffect(() => {
    async function checkUser() {
      const { data } = await supabase.auth.getUser();

      if (!data.user) {
        router.push("/login");
        return;
      }

      setUser(data.user);
      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", data.user.id)
        .single();

      if (profile) {
        setClinicName(profile.clinic_name || "");
        setDoctorName(profile.doctor_name || "");
        setPhone(profile.phone || "");
      }
    }

    checkUser();
  }, [router]);

  useEffect(() => {
    async function loadCases() {
      if (!user) return;

      const { data, error } = await supabase
        .from("cases")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        alert("Vakalar yüklenemedi: " + error.message);
        return;
      }

      setSavedCases(data || []);
    }

    loadCases();
  }, [user]);

  useEffect(() => {
    async function loadKnowledge() {
      if (!user) return;

      const { data, error } = await supabase
        .from("knowledge_items")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (!error && data) {
        setKnowledgeItems(data);
      }
    }

    loadKnowledge();
  }, [user]);

  function clearNewCaseForm() {
    setPatientName("");
    setOwnerName("");
    setStatusNote("");
    setSpecies("");
    setBreed("");
    setAge("");
    setWeight("");
    setTemperature("");
    setSex("");
    setComplaint("");
    setAnamnesis("");
    setExam("");
    setHemogram("");
    setBiochemistry("");
    setXrayReport("");
    setResult("");
    setUploadedFileName("");
  }

  function stopPdfScan() {
    stopScanRef.current = true;
    setScanStatus("Tarama durduruluyor...");
  }

  async function scanPdfFile(file: File, category: "knowledge" | "library") {
    stopScanRef.current = false;
    setSourceFileName(file.name);
    setScanningPdf(true);
    setScanProgress(2);
    setScanStatus("PDF yükleniyor ve sayfa sayısı tespit ediliyor...");

    const baseTitleDefault = file.name.replace(/\.[^/.]+$/, "");
    if (!itemTitle.trim()) {
      setItemTitle(baseTitleDefault);
    }

    try {
      const pdfjsLib: any = await import("pdfjs-dist/legacy/build/pdf.mjs");
      if (typeof window !== "undefined" && pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/legacy/build/pdf.worker.min.mjs`;
      }

      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const pdfDoc = await loadingTask.promise;
      const totalPages: number = pdfDoc.numPages || 1;

      const blockSize = 12;
      let accumulatedNotes = itemContent.trim();
      let previousPageTail = "";
      const collectedTags = new Set<string>(
        itemTags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      );

      for (let startPage = 1; startPage <= totalPages; startPage += blockSize) {
        if (stopScanRef.current) {
          setScanStatus(
            `Tarama ${Math.min(startPage - 1, totalPages)} / ${totalPages} sayfada durduruldu.`
          );
          break;
        }

        const endPage = Math.min(startPage + blockSize - 1, totalPages);
        const pct = Math.min(95, Math.round((endPage / totalPages) * 95));
        setScanProgress(pct);
        setScanStatus(`PDF taranıyor: Sayfa ${startPage}–${endPage} / ${totalPages}`);

        let blockText = "";
        let lastPageTextInBlock = "";
        const scannedImages: { base64: string; mimeType: string }[] = [];

        for (let p = startPage; p <= endPage; p++) {
          if (stopScanRef.current) break;

          const page = await pdfDoc.getPage(p);
          const textContent = await page.getTextContent();
          const pageStrings = (textContent.items || [])
            .map((it: any) => it.str || "")
            .join(" ")
            .replace(/\s+/g, " ")
            .trim();

          if (pageStrings.length > 35) {
            blockText += `\n--- Sayfa ${p} ---\n${pageStrings}`;
            lastPageTextInBlock = pageStrings;
          } else if (scannedImages.length < 4 && typeof document !== "undefined") {
            try {
              const viewport = page.getViewport({ scale: 1.2 });
              const canvas = document.createElement("canvas");
              const ctx = canvas.getContext("2d");
              if (ctx) {
                canvas.width = viewport.width;
                canvas.height = viewport.height;
                await page.render({ canvasContext: ctx, viewport }).promise;
                const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
                const base64Part = dataUrl.split(",")[1] || "";
                if (base64Part) {
                  scannedImages.push({
                    base64: base64Part,
                    mimeType: "image/jpeg",
                  });
                }
              }
            } catch {
              // Görsel render hatası olursa bloğu atlamadan devam et
            }
          }
        }

        if (!blockText.trim() && scannedImages.length === 0) {
          continue;
        }

        const res = await fetch("/api/extract-source", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chunkText: blockText,
            pageImages: scannedImages,
            category,
            fileName: file.name,
            pageRangeLabel: `Sayfa ${startPage}–${endPage} / ${totalPages}`,
            previousNotes: accumulatedNotes,
            previousPageTail,
          }),
        });

        const data = await res.json();
        if (res.ok && data?.notes) {
          const sectionHeader = `[Sayfa ${startPage}–${endPage}${
            data.title ? ` • ${data.title}` : ""
          }]`;
          accumulatedNotes = accumulatedNotes
            ? `${accumulatedNotes}\n\n${sectionHeader}\n${data.notes}`
            : `${sectionHeader}\n${data.notes}`;
          setItemContent(accumulatedNotes);

          if (lastPageTextInBlock) {
            previousPageTail = lastPageTextInBlock.slice(-1800);
          }

          if (data.species && itemSpecies === "Genel") {
            const sp = String(data.species).toLowerCase();
            if (sp.includes("kedi")) setItemSpecies("Kedi");
            else if (sp.includes("köpek") || sp.includes("kopek")) setItemSpecies("Köpek");
          }

          if (data.tags && collectedTags.size < 8) {
            String(data.tags)
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean)
              .slice(0, 3)
              .forEach((t) => collectedTags.add(t));
            setItemTags(Array.from(collectedTags).slice(0, 8).join(", "));
          }
        }
      }

      if (category === "library" && accumulatedNotes.trim()) {
        setScanStatus("Genel makale özeti oluşturuluyor...");
        const sumRes = await fetch("/api/extract-source", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "summary",
            category,
            fileName: file.name,
            previousNotes: accumulatedNotes,
          }),
        });
        const sumData = await sumRes.json();
        if (sumRes.ok && sumData?.summary) {
          accumulatedNotes = `${accumulatedNotes}\n\n[Genel Makale Özeti]\n${sumData.summary}`;
          setItemContent(accumulatedNotes);
        }
      }

      setScanProgress(100);
      setScanStatus(
        stopScanRef.current
          ? "Tarama durduruldu. Çıkarılan notları kontrol edip kaydedebilirsin."
          : `Tarama tamamlandı (${totalPages} sayfa). Notları kontrol edip kaydedebilirsin.`
      );
    } catch (err: any) {
      setScanStatus(
        "PDF taranırken hata oluştu: " + (err?.message || String(err))
      );
    }

    setScanningPdf(false);
  }

  async function addKnowledgeItem(category: "knowledge" | "library") {
    if (!user) {
      alert("Giriş yapman lazım.");
      return;
    }
    if (!itemTitle.trim() || !itemContent.trim()) {
      alert("Lütfen başlık ve klinik not gir (veya PDF tarat).");
      return;
    }

    setSavingKnowledge(true);
    const { error } = await supabase.from("knowledge_items").insert({
      user_id: user.id,
      category,
      species: itemSpecies || "Genel",
      title: itemTitle.trim(),
      tags: itemTags.trim() || null,
      content: itemContent.trim(),
    });

    if (error) {
      alert("Kaydedilemedi: " + error.message);
      setSavingKnowledge(false);
      return;
    }

    const { data } = await supabase
      .from("knowledge_items")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    setKnowledgeItems(data || []);
    setItemTitle("");
    setItemTags("");
    setItemContent("");
    setSourceFileName("");
    setScanStatus("");
    setScanProgress(0);
    setSavingKnowledge(false);
    alert(
      category === "library"
        ? "Kaynak makale notu kaydedildi."
        : "Kaynak kitap notu kaydedildi."
    );
  }

  async function deleteKnowledgeItem(id: string) {
    if (!user) return;
    const { error } = await supabase
      .from("knowledge_items")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      alert("Silinemedi: " + error.message);
      return;
    }

    setKnowledgeItems((prev) => prev.filter((item) => item.id !== id));
    if (expandedKnowledgeId === id) {
      setExpandedKnowledgeId(null);
    }
  }

  function getRelevantKnowledgeForCase() {
    const currentSpecies = species.toLowerCase();
    return knowledgeItems
      .filter((item) => {
        const s = (item.species || "Genel").toLowerCase();
        if (s === "genel" || !currentSpecies) return true;
        if (currentSpecies.includes("köpek") || currentSpecies.includes("kopek")) {
          return s.includes("köpek") || s.includes("kopek");
        }
        if (currentSpecies.includes("kedi")) {
          return s.includes("kedi");
        }
        return true;
      })
      .slice(0, 15);
  }

  function getSpeciesKey(): SpeciesKey {
    const value = species.toLowerCase();
    if (value.includes("köpek") || value.includes("kopek")) return "kopek";
    return "kedi";
  }

  function normalizeKey(key: string) {
    if (key === "T-BIL" || key === "TBIL" || key === "TOTAL BILIRUBIN") return "T_BIL";
    if (key === "D-BIL" || key === "DBIL" || key === "D BILIRUBIN") return "D_BIL";
    if (key === "TC" || key === "CHOLESTEROL") return "CHOL";
    if (key === "a-AMY" || key === "AMYL" || key === "AMYLASE") return "AMY";
    if (key === "LIPASE") return "LIP";
    if (key === "ALBUMIN") return "ALB";
    if (key === "TOTAL PROTEIN") return "TP";
    if (key === "ALB/GLOB" || key === "ALBUMIN/GLOB" || key === "A/G") return "ALB_GLOB";
    if (key === "CREATININE") return "CREA";
    if (key === "GLUCOSE") return "GLU";
    if (key === "PHOS") return "P";
    if (key === "TRIGLYCERIDES") return "TRIG";
    if (key === "LDH P-L") return "LDH";
    if (key === "RDW-CV") return "RDW";
    if (key === "RDW-SD") return "RDW_SD";
    if (key === "RET%") return "RET_PCT";
    if (key === "Neu%") return "NeuPct";
    if (key === "Lym%") return "LymPct";
    if (key === "Mon%") return "MonPct";
    if (key === "Eos%") return "EosPct";
    if (key === "Bas%") return "BasPct";
    return key;
  }

  function getReferenceRange(parameter: string) {
    return referenceRanges[getSpeciesKey()][normalizeKey(parameter)];
  }

  function normalizeUnitValue(key: string, rawVal: number): number {
    const norm = normalizeKey(key);
    if (norm === "MCHC" && rawVal > 100) return Number((rawVal / 10).toFixed(1));
    if ((norm === "ALB" || norm === "TP" || norm === "GLOB") && rawVal > 15) {
      return Number((rawVal / 10).toFixed(2));
    }
    if (norm === "CREA" && rawVal > 20) return Number((rawVal / 88.4).toFixed(2));
    if (norm === "GLU" && rawVal > 0 && rawVal < 25) return Number((rawVal * 18.02).toFixed(1));
    if (norm === "Ca" && rawVal > 0 && rawVal < 5) return Number((rawVal * 4).toFixed(2));
    if (norm === "P" && rawVal > 0 && rawVal < 3) return Number((rawVal * 3.1).toFixed(2));
    return rawVal;
  }

  function getValue(text: string, key: string) {
    const variantMap: Record<string, string[]> = {
      T_BIL: ["T_BIL", "T-BIL", "TBIL", "TOTAL BILIRUBIN"],
      D_BIL: ["D_BIL", "D-BIL", "DBIL", "D BILIRUBIN"],
      CHOL: ["CHOL", "TC", "CHOLESTEROL"],
      AMY: ["AMY", "a-AMY", "AMYL", "AMYLASE"],
      LIP: ["LIP", "LIPASE"],
      ALB: ["ALB", "ALBUMIN"],
      TP: ["TP", "TOTAL PROTEIN"],
      ALB_GLOB: ["ALB_GLOB", "ALB/GLOB", "ALBUMIN/GLOB", "A/G"],
      CREA: ["CREA", "CREATININE"],
      GLU: ["GLU", "GLUCOSE"],
      P: ["P", "PHOS"],
      TRIG: ["TRIG", "TRIGLYCERIDES"],
      LDH: ["LDH", "LDH P-L"],
      IRON: ["IRON", "Fe"],
      RDW: ["RDW", "RDW-CV"],
      RDW_SD: ["RDW_SD", "RDW-SD"],
      RET_PCT: ["RET_PCT", "RET%"],
      Neu: ["Neu#", "NEU#", "Neu", "NEU"],
      Lym: ["Lym#", "LYM#", "Lym", "LYM"],
      Mon: ["Mon#", "MON#", "Mon", "MON"],
      Eos: ["Eos#", "EOS#", "Eos", "EOS"],
      Bas: ["Bas#", "BAS#", "Bas", "BAS"],
      NeuPct: ["Neu%", "NEU%"],
      LymPct: ["Lym%", "LYM%"],
      MonPct: ["Mon%", "MON%"],
      EosPct: ["Eos%", "EOS%"],
      BasPct: ["Bas%", "BAS%"],
    };

    const variants = variantMap[key] || [key];

    for (const variant of variants) {
      const escaped = variant.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`(^|\\n|\\s)${escaped}\\s*:?\\s*(-?[0-9.]+)`, "i");
      const match = text.match(regex);
      if (match) {
        const num = Number(match[2]);
        if (num < 0) return null;
        return normalizeUnitValue(key, num);
      }
    }
    return null;
  }

  function getParameterStatus(parameter: string, value: number) {
    const range = getReferenceRange(parameter);
    if (!range) return null;
    if (value < range.min) return "Düşük";
    if (value > range.max) return "Yüksek";
    return "Normal";
  }

  function getAbnormalParameters(): AbnormalRow[] {
    const parameters = [
      { key: "WBC", label: "WBC", source: hemogram, meaning: "Lökosit yanıtı" },
      { key: "Neu", label: "Neu#", source: hemogram, meaning: "Nötrofil sayısı" },
      { key: "Lym", label: "Lym#", source: hemogram, meaning: "Lenfosit sayısı" },
      { key: "Mon", label: "Mon#", source: hemogram, meaning: "Monosit sayısı" },
      { key: "Eos", label: "Eos#", source: hemogram, meaning: "Eozinofil sayısı" },
      { key: "Bas", label: "Bas#", source: hemogram, meaning: "Bazofil sayısı" },
      { key: "NeuPct", label: "Neu%", source: hemogram, meaning: "Nötrofil oranı" },
      { key: "LymPct", label: "Lym%", source: hemogram, meaning: "Lenfosit oranı" },
      { key: "MonPct", label: "Mon%", source: hemogram, meaning: "Monosit oranı" },
      { key: "EosPct", label: "Eos%", source: hemogram, meaning: "Eozinofil oranı" },
      { key: "BasPct", label: "Bas%", source: hemogram, meaning: "Bazofil oranı" },
      { key: "RBC", label: "RBC", source: hemogram, meaning: "Eritrosit sayısı" },
      { key: "HGB", label: "HGB", source: hemogram, meaning: "Anemi değerlendirmesi" },
      { key: "HCT", label: "HCT", source: hemogram, meaning: "Hematokrit değerlendirmesi" },
      { key: "MCV", label: "MCV", source: hemogram, meaning: "Eritrosit ortalama hacmi" },
      { key: "MCH", label: "MCH", source: hemogram, meaning: "Eritrosit hemoglobini" },
      { key: "MCHC", label: "MCHC", source: hemogram, meaning: "Hemoglobin konsantrasyonu" },
      { key: "RDW", label: "RDW-CV", source: hemogram, meaning: "Eritrosit dağılım genişliği" },
      { key: "RDW_SD", label: "RDW-SD", source: hemogram, meaning: "Eritrosit boyut dağılımı" },
      { key: "PLT", label: "PLT", source: hemogram, meaning: "Trombosit değerlendirmesi" },
      { key: "MPV", label: "MPV", source: hemogram, meaning: "Ortalama trombosit hacmi" },
      { key: "PDW", label: "PDW", source: hemogram, meaning: "Trombosit dağılım genişliği" },
      { key: "PCT", label: "PCT", source: hemogram, meaning: "Trombositkrit" },
      { key: "RET", label: "RET#", source: hemogram, meaning: "Retikülosit yanıtı" },
      { key: "RET_PCT", label: "RET%", source: hemogram, meaning: "Retikülosit oranı" },
      { key: "ALB", label: "ALB", source: biochemistry, meaning: "Albumin değerlendirmesi" },
      { key: "TP", label: "TP", source: biochemistry, meaning: "Toplam protein" },
      { key: "GLOB", label: "GLOB", source: biochemistry, meaning: "Globulin değerlendirmesi" },
      { key: "ALB_GLOB", label: "ALB/GLOB", source: biochemistry, meaning: "Albumin/Globulin oranı" },
      { key: "GLU", label: "GLU", source: biochemistry, meaning: "Glukoz metabolizması" },
      { key: "BUN", label: "BUN", source: biochemistry, meaning: "Üre azotu / renal değerlendirme" },
      { key: "UREA", label: "UREA", source: biochemistry, meaning: "Üre / renal değerlendirme" },
      { key: "CREA", label: "CREA", source: biochemistry, meaning: "Kreatinin / renal değerlendirme" },
      { key: "ALT", label: "ALT", source: biochemistry, meaning: "Hepatoselüler hasar" },
      { key: "AST", label: "AST", source: biochemistry, meaning: "Kas / karaciğer ilişkili" },
      { key: "ALP", label: "ALP", source: biochemistry, meaning: "Kolestaz / hepatobilier değerlendirme" },
      { key: "GGT", label: "GGT", source: biochemistry, meaning: "Hepatobilier / safra yolu" },
      { key: "CK", label: "CK", source: biochemistry, meaning: "Kas hasarı" },
      { key: "LDH", label: "LDH", source: biochemistry, meaning: "Doku / hücre hasarı" },
      { key: "Ca", label: "Ca", source: biochemistry, meaning: "Kalsiyum dengesi" },
      { key: "P", label: "PHOS", source: biochemistry, meaning: "Fosfor dengesi" },
      { key: "Mg", label: "Mg", source: biochemistry, meaning: "Magnezyum dengesi" },
      { key: "Na", label: "Na", source: biochemistry, meaning: "Sodyum / sıvı dengesi" },
      { key: "K", label: "K", source: biochemistry, meaning: "Potasyum / elektrolit dengesi" },
      { key: "Cl", label: "Cl", source: biochemistry, meaning: "Klor / asit-baz dengesi" },
      { key: "IRON", label: "IRON", source: biochemistry, meaning: "Serum demir düzeyi" },
      { key: "T_BIL", label: "T-BIL", source: biochemistry, meaning: "Toplam bilirubin" },
      { key: "D_BIL", label: "D-BIL", source: biochemistry, meaning: "Direkt bilirubin / kolestaz" },
      { key: "IBIL", label: "IBIL", source: biochemistry, meaning: "İndirekt bilirubin / hemoliz" },
      { key: "CHOL", label: "CHOL", source: biochemistry, meaning: "Kolesterol değerlendirmesi" },
      { key: "TRIG", label: "TRIG", source: biochemistry, meaning: "Trigliserit / lipid profili" },
      { key: "VLDL", label: "VLDL", source: biochemistry, meaning: "Lipoprotein değerlendirmesi" },
      { key: "AMY", label: "AMY", source: biochemistry, meaning: "Amilaz / pankreas" },
      { key: "LIP", label: "LIP", source: biochemistry, meaning: "Lipaz / pankreas" },
      { key: "NH3", label: "NH3", source: biochemistry, meaning: "Amonyak / hepatik ensefalopati" },
      { key: "FRUCT", label: "FRUCT", source: biochemistry, meaning: "Fruktosamin / glisemik kontrol" },
      { key: "LAC", label: "LAC", source: biochemistry, meaning: "Laktat / doku perfüzyonu" },
    ];

    const rows: AbnormalRow[] = [];
    parameters.forEach((param) => {
      const value = getValue(param.source, param.key);
      const range = getReferenceRange(param.key);
      if (value === null || !range) return;
      const status = getParameterStatus(param.key, value);
      if (status && status !== "Normal") {
        rows.push([param.label, value, `${range.min} - ${range.max}`, status, param.meaning]);
      }
    });
    return rows;
  }

  function getRiskSummary() {
    const abnormalCount = getAbnormalParameters().length;
    const plt = getValue(hemogram, "PLT");
    const hgb = getValue(hemogram, "HGB");
    const hct = getValue(hemogram, "HCT");
    const ck = getValue(biochemistry, "CK");
    const crea = getValue(biochemistry, "CREA");
    const bun = getValue(biochemistry, "BUN");

    const hematologyRisk =
      (plt !== null && plt < (getReferenceRange("PLT")?.min ?? 100)) ||
      (hgb !== null && hgb < (getReferenceRange("HGB")?.min ?? 9)) ||
      (hct !== null && hct < (getReferenceRange("HCT")?.min ?? 30));
    const muscleRisk = ck !== null && ck > (getReferenceRange("CK")?.max ?? 315);
    const renalRisk =
      (crea !== null && crea > (getReferenceRange("CREA")?.max ?? 2.4)) ||
      (bun !== null && bun > (getReferenceRange("BUN")?.max ?? 36));

    let generalRisk = "Düşük";
    if (abnormalCount >= 2) generalRisk = "Orta";
    if (abnormalCount >= 4) generalRisk = "Orta-Yüksek";
    if (abnormalCount >= 6) generalRisk = "Yüksek";

    return {
      generalRisk,
      abnormalCount,
      hematology: hematologyRisk ? "Riskli" : "Stabil",
      muscle: muscleRisk ? "Şüpheli" : "Stabil",
      renal: renalRisk ? "Riskli" : "Stabil",
    };
  }

  function getMissingData() {
    const missing = [];
    if (!patientName) missing.push("Hayvan adı");
    if (!ownerName) missing.push("Hasta sahibi");
    if (!species) missing.push("Tür");
    if (!breed) missing.push("Irk");
    if (!age) missing.push("Yaş");
    if (!sex) missing.push("Cinsiyet");
    if (!weight) missing.push("Kilo");
    if (!temperature) missing.push("Ateş");
    if (!complaint) missing.push("Şikayet");
    if (!anamnesis) missing.push("Anamnez");
    if (!exam) missing.push("Fizik muayene");
    if (!hemogram) missing.push("Hemogram");
    if (!biochemistry) missing.push("Biyokimya");
    if (!xrayReport) missing.push("Röntgen raporu");
    return missing;
  }

  async function analyze() {
    if (!hemogram && !biochemistry) {
      setResult("Lütfen önce hemogram/biyokimya gir veya laboratuvar fotoğrafı seç.");
      return;
    }
    setLoading(true);
    setResult("");
    try {
      const relevantKnowledge = getRelevantKnowledgeForCase();
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName,
          ownerName,
          statusNote,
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
          knowledgeItems: relevantKnowledge,
        }),
      });
      const data = await response.json();
      setResult(data.result || "Rapor oluşturulamadı.");
    } catch (error) {
      setResult("Bağlantı hatası: " + String(error));
    }
    setLoading(false);
  }

  function loadDemoCase() {
    setPatientName("Boncuk");
    setOwnerName("");
    setStatusNote("Acil değerlendirme");
    setSpecies("Kedi");
    setBreed("Tekir");
    setAge("3");
    setWeight("3.8");
    setTemperature("39.7");
    setSex("Erkek");
    setComplaint("Halsizlik, iştahsızlık, hareket etmek istememe.");
    setAnamnesis("Hasta son 2 gündür iştahsız. Travma öyküsü net değil. Aşı geçmişi bilinmiyor.");
    setExam("Mukozalar hafif soluk. Dehidrasyon şüphesi var. Ateş bilgisi yok.");
    setHemogram(`WBC: 12.16\nNeu#: 8.33\nLym#: 2.95\nRBC: 4.92\nHGB: 8.2\nHCT: 24.1\nMCV: 49.0\nPLT: 57`);
    setBiochemistry(`ALB: 26.8\nTP: 59.1\nCa: 1.42\nGLU: 5.70\nBUN: 9.37\nP: 0.74\nALT: 206\nAST: 78\nT-BIL: 4.66\nCREA: 135\nCK: 2045`);
    setXrayReport("Röntgen raporu mevcut değil.");
    setUploadedFileName("");
  }

  async function handleLabFile(file: File) {
    setUploadedFileName(file.name);
    setOcrLoading(true);
    setResult("");

    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const resultStr = String(reader.result || "");
          const base64Part = resultStr.split(",")[1] || "";
          resolve(base64Part);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const res = await fetch("/api/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: base64Data,
          mimeType: file.type || "image/jpeg",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setResult("Fotoğraf okuma hatası: " + (data.error || "Bilinmeyen hata"));
      } else {
        if (data.hemogram) setHemogram(data.hemogram);
        if (data.biochemistry) setBiochemistry(data.biochemistry);
      }
    } catch (err) {
      setResult("Fotoğraf okunurken hata oluştu: " + String(err));
    }

    setOcrLoading(false);
  }

  async function saveCase() {
    if (!user) {
      alert("Giriş yapman lazım.");
      return;
    }

    const basePayload = {
      user_id: user.id,
      species,
      breed,
      age,
      sex,
      complaint,
      hemogram,
      biochemistry,
      result,
    };

    const fullPayload: Record<string, any> = {
      ...basePayload,
      patient_name: patientName.trim() || null,
      owner_name: ownerName.trim() || null,
      status_note: statusNote.trim() || null,
    };

    let { error } = await supabase.from("cases").insert(fullPayload);

    if (error && error.message.toLowerCase().includes("column")) {
      const withoutStatus = await supabase.from("cases").insert({
        ...basePayload,
        patient_name: patientName.trim() || null,
        owner_name: ownerName.trim() || null,
      });
      if (withoutStatus.error && withoutStatus.error.message.toLowerCase().includes("column")) {
        const minimal = await supabase.from("cases").insert(basePayload);
        error = minimal.error;
      } else {
        error = withoutStatus.error;
      }
    }

    if (error) {
      alert(error.message);
      return;
    }

    const { data } = await supabase
      .from("cases")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    setSavedCases(data || []);
    alert("Vaka kaydedildi.");
  }

  async function deleteCase(id: string) {
    if (!user) return;
    const { error } = await supabase
      .from("cases")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      alert("Vaka silinemedi: " + error.message);
      return;
    }

    setSavedCases((prev) => prev.filter((item) => item.id !== id));
  }

  async function logout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  async function saveProfile() {
    if (!user) return;

    const { error } = await supabase.from("profiles").upsert({
      user_id: user.id,
      clinic_name: clinicName,
      doctor_name: doctorName,
      phone,
    });

    if (error) {
      alert(error.message);
      return;
    }

    alert("Profil kaydedildi.");
  }

  function copyReport() {
    navigator.clipboard.writeText(cleanDisplayText(result));
  }

  function downloadPDF() {
    window.print();
  }

  const formattedDate = new Date().toLocaleDateString("tr-TR");
  const riskSummary = getRiskSummary();
  const abnormalRows = getAbnormalParameters();

  const normalizedCaseSearch = caseSearch.trim().toLowerCase();
  const filteredSavedCases = savedCases.filter((item) => {
    const itemSp = (item.species || "").trim().toLowerCase();
    if (caseSpeciesFilter === "kedi" && !itemSp.includes("kedi")) return false;
    if (
      caseSpeciesFilter === "kopek" &&
      !itemSp.includes("köpek") &&
      !itemSp.includes("kopek")
    ) {
      return false;
    }

    if (caseDateFilter) {
      const itemLocalDate = toLocalDateInputString(item.created_at || item.createdAt);
      if (itemLocalDate !== caseDateFilter) return false;
    }

    if (!normalizedCaseSearch) return true;
    const haystack = [
      item.patient_name || "",
      item.owner_name || "",
      item.status_note || "",
      item.species || "",
      item.breed || "",
      item.complaint || "",
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalizedCaseSearch);
  });

  const normalizedSearch = knowledgeSearch.trim().toLowerCase();
  const filteredKnowledgeList = knowledgeItems.filter((item) => {
    const matchesCategory =
      activePanel === "library" ? item.category === "library" : item.category !== "library";
    if (!matchesCategory) return false;

    const itemSp = (item.species || "Genel").trim().toLowerCase();
    if (knowledgeSpeciesFilter === "kedi" && !itemSp.includes("kedi")) return false;
    if (
      knowledgeSpeciesFilter === "kopek" &&
      !itemSp.includes("köpek") &&
      !itemSp.includes("kopek")
    ) {
      return false;
    }
    if (knowledgeSpeciesFilter === "genel" && itemSp !== "genel") return false;

    if (!normalizedSearch) return true;

    const haystack = [
      item.title || "",
      item.tags || "",
      item.species || "",
      item.content || "",
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(normalizedSearch);
  });

  function renderPdfReportLine(line: string, index: number) {
    const cleaned = cleanDisplayText(line);
    if (!cleaned) return null;

    if (cleaned.startsWith("## ")) {
      return (
        <h4
          key={index}
          className="avoid-break mt-2.5 mb-1 text-[11.5px] font-extrabold text-slate-900 border-b border-slate-300 pb-0.5 uppercase tracking-wide"
        >
          {cleaned.replace(/^##\s+/, "")}
        </h4>
      );
    }

    if (cleaned.startsWith("### ") || cleaned.startsWith("# ")) {
      return (
        <h5
          key={index}
          className="avoid-break mt-2 mb-0.5 text-[11px] font-bold text-slate-800"
        >
          {cleaned.replace(/^#{1,3}\s+/, "")}
        </h5>
      );
    }

    if (cleaned.startsWith("- ")) {
      return (
        <p key={index} className="avoid-break text-[10.5px] leading-[1.35] text-slate-700 pl-2.5 my-0.5">
          • {cleaned.replace(/^-\s+/, "")}
        </p>
      );
    }

    return (
      <p key={index} className="text-[10.5px] leading-[1.35] text-slate-700 my-0.5">
        {cleaned}
      </p>
    );
  }

  function renderScreenReportLine(line: string, index: number) {
    const cleaned = cleanDisplayText(line);
    if (!cleaned) return null;

    if (cleaned.startsWith("## ") || cleaned.startsWith("# ")) {
      return (
        <h2
          key={index}
          className="text-cyan-300 font-bold text-base mt-5 mb-2 border-b border-slate-800 pb-1.5"
        >
          {cleaned.replace(/^#{1,3}\s+/, "")}
        </h2>
      );
    }

    if (cleaned.startsWith("### ")) {
      return (
        <h3 key={index} className="text-slate-100 font-semibold text-sm mt-3 mb-1">
          {cleaned.replace(/^###\s+/, "")}
        </h3>
      );
    }

    if (cleaned.startsWith("- ")) {
      return (
        <div
          key={index}
          className="pl-3 border-l-2 border-cyan-500/40 text-slate-300 text-sm py-0.5"
        >
          • {cleaned.replace(/^-\s+/, "")}
        </div>
      );
    }

    return (
      <p key={index} className="text-slate-300 text-sm leading-relaxed">
        {cleaned}
      </p>
    );
  }

  return (
    <main className="screen-only-main min-h-screen bg-slate-950 text-slate-100">
      <div className="pdf-report-only hidden bg-white text-slate-900">
        <div className="avoid-break rounded-lg overflow-hidden border border-slate-300 bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
          <div>
            <div className="text-[9.5px] font-bold uppercase tracking-widest text-cyan-300">
              VetLabAI • Klinik Karar Destek Sistemi
            </div>
            <h1 className="text-base font-black tracking-tight mt-0.5">
              {clinicName || "Veteriner Klinik Değerlendirme Raporu"}
            </h1>
            <p className="text-[11px] text-slate-300">
              {doctorName || "Veteriner Hekim"} {phone ? `• ${phone}` : ""}
            </p>
          </div>
          <div className="text-right">
            <div className="inline-block rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 px-2 py-0.5 text-[11px] font-bold">
              Risk: {riskSummary.generalRisk}
            </div>
            <div className="text-[10px] text-slate-300 mt-1">Tarih: {formattedDate}</div>
          </div>
        </div>

        <div className="avoid-break mt-2 grid grid-cols-4 gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px]">
          <div>
            <span className="block text-[9px] text-slate-500 uppercase">Hayvan / Tür / Irk</span>
            <strong className="text-slate-900">
              {patientName ? `${patientName} • ` : ""}
              {species || "—"} {breed ? `• ${breed}` : ""}
            </strong>
          </div>
          <div>
            <span className="block text-[9px] text-slate-500 uppercase">Yaş / Cinsiyet</span>
            <strong className="text-slate-900">
              {age ? `${age} yaş` : "—"} {sex ? `• ${sex}` : ""}
            </strong>
          </div>
          <div>
            <span className="block text-[9px] text-slate-500 uppercase">Kilo / Ateş</span>
            <strong className="text-slate-900">
              {weight ? `${weight} kg` : "—"} {temperature ? `• ${temperature} °C` : ""}
            </strong>
          </div>
          <div>
            <span className="block text-[9px] text-slate-500 uppercase">Sistem Özeti</span>
            <strong className="text-slate-900">
              Hem: {riskSummary.hematology} • Kas: {riskSummary.muscle}
            </strong>
          </div>
        </div>

        {(ownerName || statusNote || complaint) && (
          <div className="avoid-break mt-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] space-y-0.5">
            {ownerName && (
              <div>
                <span className="font-bold text-slate-800">Hasta Sahibi: </span>
                <span className="text-slate-700">{cleanDisplayText(ownerName)}</span>
              </div>
            )}
            {statusNote && (
              <div>
                <span className="font-bold text-slate-800">Durum / Etiket Notu: </span>
                <span className="text-slate-700">{cleanDisplayText(statusNote)}</span>
              </div>
            )}
            {complaint && (
              <div>
                <span className="font-bold text-slate-800">Başvuru Şikayeti: </span>
                <span className="text-slate-700">{cleanDisplayText(complaint)}</span>
              </div>
            )}
          </div>
        )}

        <div className="avoid-break mt-2 rounded-lg border border-slate-200 overflow-hidden">
          <div className="bg-slate-100 px-3 py-1.5 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-[11px] font-extrabold text-slate-900 uppercase tracking-wide">
              Anormal Laboratuvar Parametreleri ({abnormalRows.length})
            </h3>
            <span className="text-[9.5px] text-slate-500">
              Referans: {getSpeciesKey() === "kopek" ? "Köpek" : "Kedi"}
            </span>
          </div>

          {abnormalRows.length === 0 ? (
            <div className="px-3 py-2 text-[11px] text-slate-600">
              Referans dışı parametre saptanmadı.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-[10px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-1 px-2 font-bold">Parametre</th>
                  <th className="py-1 px-2 font-bold">Sonuç</th>
                  <th className="py-1 px-2 font-bold">Referans</th>
                  <th className="py-1 px-2 font-bold">Durum</th>
                  <th className="py-1 px-2 font-bold">Klinik Anlam</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {abnormalRows.map((row, i) => (
                  <tr key={i} className={i % 2 === 1 ? "bg-slate-50/60" : "bg-white"}>
                    <td className="py-0.5 px-2 font-bold text-slate-900">{row[0]}</td>
                    <td className="py-0.5 px-2 font-semibold text-slate-800">{row[1]}</td>
                    <td className="py-0.5 px-2 text-slate-600">{row[2]}</td>
                    <td className="py-0.5 px-2">
                      <span
                        className={
                          row[3] === "Yüksek"
                            ? "font-bold text-red-700"
                            : "font-bold text-amber-700"
                        }
                      >
                        {row[3]}
                      </span>
                    </td>
                    <td className="py-0.5 px-2 text-slate-700">{row[4]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="mt-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
          <h3 className="avoid-break text-[11px] font-extrabold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1 mb-1.5">
            Klinik Değerlendirme ve Öneriler
          </h3>
          {(result || "Analiz sonucu bulunmuyor.")
            .split("\n")
            .map((line, idx) => renderPdfReportLine(line, idx))}
        </div>

        <div className="avoid-break mt-2.5 pt-2 border-t border-slate-300 flex items-end justify-between text-[11px]">
          <div>
            <div className="font-bold text-slate-900">
              {doctorName || "Sorumlu Veteriner Hekim"}
            </div>
            <div className="text-[10px] text-slate-500">
              {clinicName || "Klinik"} • İmza / Kaşe
            </div>
          </div>
          <div className="max-w-md text-right text-[9.5px] text-slate-500 leading-tight">
            Bu rapor VetLabAI klinik karar destek amaçlı üretilmiştir; kesin tanı ve tedavi
            sorumluluğu sorumlu veteriner hekimdedir.
          </div>
        </div>
      </div>

      <div className="flex min-h-screen">
        <aside className="no-print w-72 bg-slate-900 border-r border-slate-800 p-6 hidden lg:block">
          <div className="mb-10">
            <div className="text-2xl font-black tracking-tight text-cyan-300">VetLabAI</div>
            <div className="text-sm text-slate-400 mt-1">Klinik Karar Destek</div>
          </div>
          <nav className="space-y-2 text-sm">
            <div className="space-y-2">
              {menuItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActivePanel(item.id)}
                  className={
                    activePanel === item.id
                      ? "w-full text-left bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 rounded-xl px-4 py-3 font-semibold"
                      : "w-full text-left text-slate-400 rounded-xl px-4 py-3 hover:bg-slate-800"
                  }
                >
                  {item.label}
                </button>
              ))}
            </div>
            <button
              onClick={logout}
              className="w-full text-left text-red-300 rounded-xl px-4 py-3 hover:bg-red-500/10"
            >
              Çıkış Yap
            </button>
          </nav>
          <div className="mt-10 rounded-2xl bg-slate-800/70 border border-slate-700 p-4">
            <div className="text-xs text-slate-400">MVP Durumu</div>
            <div className="mt-2 text-green-300 font-bold">Stabil Demo Aktif</div>
            <div className="text-xs text-slate-500 mt-2">
              {knowledgeItems.length} kaynak not aktif.
            </div>
          </div>
        </aside>

        <section className="flex-1 p-6 lg:p-8">
          <div className="no-print flex lg:hidden gap-2 overflow-x-auto pb-3 mb-4">
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActivePanel(item.id)}
                className={
                  activePanel === item.id
                    ? "shrink-0 bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 rounded-xl px-3.5 py-2 text-xs font-semibold"
                    : "shrink-0 bg-slate-900 text-slate-400 border border-slate-800 rounded-xl px-3.5 py-2 text-xs"
                }
              >
                {item.label}
              </button>
            ))}
          </div>

          {activePanel === "history" && (
            <div className="no-print mb-6 rounded-2xl bg-slate-900 border border-slate-800 p-6">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-2xl font-bold">Geçmiş Vakalar</h2>
                  <p className="text-sm text-slate-400 mt-1">
                    Hasta sahibi, hayvan adı, tür veya gün seçerek vakaları filtreleyip açabilirsin.
                  </p>
                </div>
                <button
                  onClick={() => setActivePanel("new-case")}
                  className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 font-semibold rounded-xl px-4 py-2.5 text-sm self-start"
                >
                  Yeni Vakaya Dön
                </button>
              </div>

              <div className="mb-5 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2">
                <input
                  value={caseSearch}
                  onChange={(e) => setCaseSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                    }
                  }}
                  placeholder="Hasta sahibi, hayvan adı veya durum notu ile ara..."
                  className="flex-1 min-w-[220px] bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-100"
                />
                <select
                  value={caseSpeciesFilter}
                  onChange={(e) => setCaseSpeciesFilter(e.target.value)}
                  aria-label="Vaka tür filtresi"
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 shrink-0"
                >
                  <option value="all">Tür: Tümü</option>
                  <option value="kedi">Kedi</option>
                  <option value="kopek">Köpek</option>
                </select>
                <input
                  type="date"
                  value={caseDateFilter}
                  onChange={(e) => setCaseDateFilter(e.target.value)}
                  aria-label="Vaka günü seç"
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 shrink-0"
                />
                <button
                  type="button"
                  onClick={() => setCaseSearch((prev) => prev.trim())}
                  className="bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold rounded-xl px-4 py-2.5 text-sm shrink-0"
                >
                  Ara
                </button>
                {(caseSearch || caseSpeciesFilter !== "all" || caseDateFilter) && (
                  <button
                    type="button"
                    onClick={() => {
                      setCaseSearch("");
                      setCaseSpeciesFilter("all");
                      setCaseDateFilter("");
                    }}
                    className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold rounded-xl px-4 py-2.5 text-sm shrink-0"
                  >
                    Temizle
                  </button>
                )}
              </div>

              {filteredSavedCases.length === 0 && (
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-5 text-slate-500 text-sm">
                  {normalizedCaseSearch || caseSpeciesFilter !== "all" || caseDateFilter
                    ? "Seçili filtre kriterleriyle eşleşen geçmiş vaka bulunamadı."
                    : "Henüz kaydedilmiş vaka yok."}
                </div>
              )}

              <div className="space-y-3">
                {filteredSavedCases.map((item) => {
                  const animalLabel = [
                    item.patient_name || "",
                    item.species || "Tür yok",
                    item.breed || "",
                  ]
                    .filter(Boolean)
                    .join(" • ");

                  return (
                    <div
                      key={item.id}
                      className="rounded-xl bg-slate-950 border border-slate-800 p-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-slate-100">
                              Hayvan: {animalLabel}
                            </span>
                            {item.status_note && (
                              <span className="text-xs bg-amber-500/10 text-amber-200 border border-amber-500/30 rounded-full px-2.5 py-0.5">
                                {item.status_note}
                              </span>
                            )}
                          </div>
                          <div className="text-sm text-cyan-300 font-medium mt-0.5">
                            Hasta Sahibi: {item.owner_name || "Belirtilmedi"}
                          </div>
                          <div className="text-xs text-slate-500 mt-1">
                            {item.created_at
                              ? new Date(item.created_at).toLocaleDateString("tr-TR")
                              : item.createdAt}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                          <button
                            onClick={() => {
                              setPatientName(item.patient_name || "");
                              setOwnerName(item.owner_name || "");
                              setStatusNote(item.status_note || "");
                              setSpecies(item.species || "");
                              setBreed(item.breed || "");
                              setAge(item.age || "");
                              setSex(item.sex || "");
                              setWeight(item.weight || "");
                              setTemperature(item.temperature || "");
                              setComplaint(item.complaint || "");
                              setAnamnesis(item.anamnesis || "");
                              setExam(item.exam || "");
                              setHemogram(item.hemogram || "");
                              setBiochemistry(item.biochemistry || "");
                              setXrayReport(item.xrayReport || "");
                              setResult(item.result || "");
                              setActivePanel("new-case");
                            }}
                            className="bg-cyan-400 text-slate-950 font-bold rounded-xl px-4 py-2 text-sm"
                          >
                            Vakayı Aç
                          </button>
                          <button
                            onClick={() => deleteCase(item.id)}
                            className="bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/20 font-semibold rounded-xl px-3.5 py-2 text-sm"
                          >
                            Sil
                          </button>
                        </div>
                      </div>

                      <div className="text-sm text-slate-400 mt-3">
                        {item.complaint || "Şikayet bilgisi yok"}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {(activePanel === "knowledge" || activePanel === "library") && (
            <div className="no-print mb-6 rounded-2xl bg-slate-900 border border-slate-800 p-6">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-5">
                <div>
                  <h2 className="text-2xl font-bold">
                    {activePanel === "library" ? "Kaynak Makaleler" : "Kaynak Kitaplar"}
                  </h2>
                  <p className="text-sm text-slate-400 mt-1">
                    {activePanel === "library"
                      ? "PDF makaleyi tek parça yükle; yapay zeka sayfa sayfa tarayıp not ve genel özet çıkarsın."
                      : "Kaynak kitap PDF'ini tek parça yükle; yapay zeka blok blok tarayıp konu/klinik not çıkarsın."}
                  </p>
                </div>
                <button
                  onClick={() => setActivePanel("new-case")}
                  className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 font-semibold rounded-xl px-4 py-2.5 text-sm self-start"
                >
                  Vaka Analizine Dön
                </button>
              </div>

              <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 mb-6">
                <div className="rounded-xl bg-slate-900/80 border border-dashed border-slate-700 p-4 mb-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <div className="font-bold text-sm text-cyan-300">
                        PDF Kaynak Tarayıcı
                      </div>
                      <div className="text-xs text-slate-400 mt-1">
                        {scanStatus ||
                          "PDF dosyasını seç; sistem sayfaları parça parça tarayıp klinik notları aşağıya çıkarsın."}
                      </div>
                      {sourceFileName && (
                        <div className="text-xs text-slate-300 mt-1">
                          Dosya: {sourceFileName}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {scanningPdf && (
                        <button
                          onClick={stopPdfScan}
                          className="bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-200 rounded-xl px-3.5 py-2.5 text-xs font-bold"
                        >
                          Taramayı Durdur
                        </button>
                      )}
                      <label className="cursor-pointer bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-xl px-4 py-2.5 text-sm text-slate-100 font-semibold text-center">
                        {scanningPdf ? "Taranıyor..." : "PDF Seç ve Tara"}
                        <input
                          type="file"
                          accept="application/pdf"
                          disabled={scanningPdf}
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              scanPdfFile(
                                file,
                                activePanel === "library" ? "library" : "knowledge"
                              );
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  {(scanningPdf || scanProgress > 0) && (
                    <div className="mt-3">
                      <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-cyan-400 transition-all duration-300"
                          style={{ width: `${scanProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input
                    value={itemTitle}
                    onChange={(e) => setItemTitle(e.target.value)}
                    placeholder={
                      activePanel === "library"
                        ? "Kaynak Makale Başlığı"
                        : "Kaynak Kitap / Konu Başlığı"
                    }
                    className="bg-slate-900 border border-slate-700 rounded-xl p-3 text-sm"
                  />
                  <select
                    value={itemSpecies}
                    onChange={(e) => setItemSpecies(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-xl p-3 text-sm"
                  >
                    <option value="Genel">Tür: Genel (Kedi + Köpek)</option>
                    <option value="Kedi">Tür: Kedi</option>
                    <option value="Köpek">Tür: Köpek</option>
                  </select>
                  <input
                    value={itemTags}
                    onChange={(e) => setItemTags(e.target.value)}
                    placeholder="Etiketler (örn: ALT, T-BIL, anemi)"
                    className="bg-slate-900 border border-slate-700 rounded-xl p-3 text-sm"
                  />
                </div>

                <textarea
                  value={itemContent}
                  onChange={(e) => setItemContent(e.target.value)}
                  placeholder="Taranan PDF'den çıkarılan klinik notlar burada birikir; istersen düzenleyip veya elle ekleyip kaydedebilirsin..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 h-40 mt-3 text-sm"
                />

                <button
                  onClick={() =>
                    addKnowledgeItem(activePanel === "library" ? "library" : "knowledge")
                  }
                  disabled={savingKnowledge || scanningPdf}
                  className="mt-3 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold rounded-xl px-5 py-3 text-sm"
                >
                  {savingKnowledge
                    ? "Kaydediliyor..."
                    : activePanel === "library"
                      ? "Kaynak Makaleyi Kaydet"
                      : "Kaynak Kitap Notunu Kaydet"}
                </button>
              </div>

              <div className="mb-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  value={knowledgeSearch}
                  onChange={(e) => setKnowledgeSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                    }
                  }}
                  placeholder={
                    activePanel === "library"
                      ? "Makalelerde başlık, etiket veya konuya göre ara..."
                      : "Kitaplarda başlık, etiket veya konuya göre ara..."
                  }
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-100"
                />
                <select
                  value={knowledgeSpeciesFilter}
                  onChange={(e) => setKnowledgeSpeciesFilter(e.target.value)}
                  aria-label="Tür filtresi"
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 shrink-0"
                >
                  <option value="all">Tür: Tümü</option>
                  <option value="kedi">Kedi</option>
                  <option value="kopek">Köpek</option>
                  <option value="genel">Genel</option>
                </select>
                <button
                  type="button"
                  onClick={() => setKnowledgeSearch((prev) => prev.trim())}
                  className="bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold rounded-xl px-4 py-2.5 text-sm shrink-0"
                >
                  Ara
                </button>
                {(knowledgeSearch || knowledgeSpeciesFilter !== "all") && (
                  <button
                    type="button"
                    onClick={() => {
                      setKnowledgeSearch("");
                      setKnowledgeSpeciesFilter("all");
                    }}
                    className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold rounded-xl px-4 py-2.5 text-sm shrink-0"
                  >
                    Temizle
                  </button>
                )}
              </div>

              {filteredKnowledgeList.length === 0 ? (
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-5 text-slate-500 text-sm">
                  {normalizedSearch || knowledgeSpeciesFilter !== "all"
                    ? "Seçili filtre ve arama kriteriyle eşleşen kayıt bulunamadı."
                    : "Bu bölümde henüz kayıtlı not bulunmuyor. Yukarıdan bir PDF taratabilir veya not ekleyebilirsin."}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredKnowledgeList.map((item) => {
                    const isExpanded = expandedKnowledgeId === item.id;
                    return (
                      <div
                        key={item.id}
                        onClick={() =>
                          setExpandedKnowledgeId((prev) => (prev === item.id ? null : item.id))
                        }
                        className={`cursor-pointer rounded-xl bg-slate-950 hover:bg-slate-900/90 border p-4 transition ${
                          isExpanded
                            ? "md:col-span-2 border-cyan-500/40"
                            : "border-slate-800 hover:border-cyan-500/40"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-bold text-slate-100 text-sm">{item.title}</h3>
                              <span className="text-[11px] bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 rounded-full px-2.5 py-0.5">
                                {item.species || "Genel"}
                              </span>
                            </div>
                            {item.tags && (
                              <div className="text-xs text-slate-400 mt-1.5">{item.tags}</div>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs text-cyan-300 font-semibold">
                              {isExpanded ? "Kapat" : "Oku"}
                            </span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteKnowledgeItem(item.id);
                              }}
                              className="text-xs bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/20 rounded-xl px-3 py-1.5"
                            >
                              Sil
                            </button>
                          </div>
                        </div>

                        {!isExpanded && (
                          <p className="text-xs text-slate-400 mt-2.5 line-clamp-2 leading-relaxed">
                            {item.content}
                          </p>
                        )}

                        {isExpanded && (
                          <div className="mt-3 pt-3 border-t border-slate-800 text-sm text-slate-300 whitespace-pre-line leading-relaxed">
                            {item.content}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activePanel === "settings" && (
            <div className="no-print mb-6 rounded-2xl bg-slate-900 border border-slate-800 p-6">
              <h2 className="text-2xl font-bold mb-4">Klinik Profili</h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  value={clinicName}
                  onChange={(e) => setClinicName(e.target.value)}
                  placeholder="Klinik Adı"
                  className="bg-slate-950 border border-slate-700 rounded-xl p-3"
                />

                <input
                  value={doctorName}
                  onChange={(e) => setDoctorName(e.target.value)}
                  placeholder="Veteriner Hekim"
                  className="bg-slate-950 border border-slate-700 rounded-xl p-3"
                />

                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Telefon"
                  className="bg-slate-950 border border-slate-700 rounded-xl p-3"
                />
              </div>

              <button
                onClick={saveProfile}
                className="mt-4 bg-cyan-400 text-slate-950 font-bold rounded-xl px-5 py-3"
              >
                Profili Kaydet
              </button>
            </div>
          )}

          {activePanel === "new-case" && (
            <>
              <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
                <div>
                  <div className="text-sm text-cyan-300 font-semibold">Veteriner Klinik Paneli</div>
                  <h1 className="text-4xl font-black mt-1">AI Destekli Vaka Analizi</h1>
                  <p className="text-slate-400 mt-2">
                    Kedi ve köpeklerde laboratuvar, anamnez ve görüntüleme raporlarını birlikte değerlendirir.
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={clearNewCaseForm}
                    className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold rounded-xl px-4 py-3 text-sm"
                  >
                    Formu Temizle
                  </button>
                  <button
                    type="button"
                    onClick={loadDemoCase}
                    className="bg-cyan-400 text-slate-950 font-bold rounded-xl px-5 py-3 text-sm"
                  >
                    Demo Vakayı Yükle
                  </button>
                </div>
              </header>

              <div className="grid grid-cols-1 xl:grid-cols-4 gap-4 mb-6">
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
                  <div className="text-xs text-slate-400">Hasta</div>
                  <div className="text-2xl font-bold mt-2">
                    {patientName ? `${patientName} (${species || "—"})` : species || "—"}
                  </div>
                  <div className="text-sm text-slate-500">
                    {breed || "Irk bilinmiyor"}
                    {ownerName ? ` • Sahibi: ${ownerName}` : ""}
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
                  <div className="text-xs text-slate-400">Yaş / Cinsiyet</div>
                  <div className="text-2xl font-bold mt-2">{age || "—"}</div>
                  <div className="text-sm text-slate-500">{sex || "Cinsiyet yok"}</div>
                </div>
                <div className="rounded-2xl bg-red-500/10 border border-red-500/20 p-5">
                  <div className="text-xs text-red-300">Risk Seviyesi</div>
                  <div className="text-2xl font-bold mt-2 text-red-200">{riskSummary.generalRisk}</div>
                  <div className="text-sm text-red-300/70">
                    {riskSummary.abnormalCount} anormal parametre
                  </div>
                </div>
                <div className="rounded-2xl bg-amber-500/10 border border-amber-500/20 p-5">
                  <div className="text-xs text-amber-300">Eksik Veri</div>
                  <div className="text-2xl font-bold mt-2 text-amber-200">
                    {getMissingData().length} Alan
                  </div>
                  <div className="text-sm text-amber-300/70">
                    {getMissingData().length > 0
                      ? getMissingData().slice(0, 3).join(", ")
                      : "Eksik veri yok"}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <div className="no-print rounded-2xl bg-slate-900 border border-slate-800 p-6">
                  <div className="flex items-center justify-between mb-5">
                    <h2 className="text-2xl font-bold">Vaka Girişi</h2>
                    <span className="text-xs bg-slate-800 border border-slate-700 rounded-full px-3 py-1 text-slate-400">
                      Kedi / Köpek MVP
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      placeholder="Hayvan Adı (örn: Boncuk)"
                      className="bg-slate-950 border border-slate-700 rounded-xl p-3"
                    />
                    <input
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      placeholder="Hasta Sahibi (Ad Soyad)"
                      className="bg-slate-950 border border-slate-700 rounded-xl p-3"
                    />
                    <input
                      value={species}
                      onChange={(e) => setSpecies(e.target.value)}
                      placeholder="Tür"
                      className="bg-slate-950 border border-slate-700 rounded-xl p-3"
                    />
                    <input
                      value={breed}
                      onChange={(e) => setBreed(e.target.value)}
                      placeholder="Irk"
                      className="bg-slate-950 border border-slate-700 rounded-xl p-3"
                    />
                    <input
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="Yaş"
                      className="bg-slate-950 border border-slate-700 rounded-xl p-3"
                    />
                    <input
                      value={sex}
                      onChange={(e) => setSex(e.target.value)}
                      placeholder="Cinsiyet"
                      className="bg-slate-950 border border-slate-700 rounded-xl p-3"
                    />
                    <input
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                      placeholder="Kilo (kg)"
                      className="bg-slate-950 border border-slate-700 rounded-xl p-3 text-white"
                    />
                    <input
                      value={temperature}
                      onChange={(e) => setTemperature(e.target.value)}
                      placeholder="Ateş (°C)"
                      className="bg-slate-950 border border-slate-700 rounded-xl p-3 text-white"
                    />
                    <input
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="Durum / Etiket Notu (örn: Tedavi başlandı, Kontrol çağrıldı)"
                      className="bg-slate-950 border border-slate-700 rounded-xl p-3 md:col-span-2"
                    />
                  </div>
                  <textarea
                    value={complaint}
                    onChange={(e) => setComplaint(e.target.value)}
                    placeholder="Şikayet"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 h-20 mt-3"
                  />
                  <textarea
                    value={anamnesis}
                    onChange={(e) => setAnamnesis(e.target.value)}
                    placeholder="Anamnez"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 h-24 mt-3"
                  />
                  <textarea
                    value={exam}
                    onChange={(e) => setExam(e.target.value)}
                    placeholder="Fizik muayene bulguları"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 h-24 mt-3"
                  />

                  <div className="mt-3 rounded-2xl bg-slate-950 border border-slate-700 p-4">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <div className="font-bold text-sm">Cihaz Fotoğrafı / Lab Görseli Okut</div>
                        <div className="text-xs text-slate-500 mt-1">
                          {ocrLoading
                            ? "Fotoğraftaki hemogram ve biyokimya değerleri okunuyor..."
                            : "Hemogram veya biyokimya ekranının fotoğrafını çek veya seç; kutulara otomatik dolsun."}
                        </div>
                        {uploadedFileName && (
                          <div className="mt-2 text-xs text-cyan-300">
                            Seçilen dosya: {uploadedFileName}
                          </div>
                        )}
                      </div>
                      <label className="cursor-pointer bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-200 shrink-0">
                        {ocrLoading ? "Okunuyor..." : "Fotoğraf Seç"}
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleLabFile(file);
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                    <textarea
                      value={hemogram}
                      onChange={(e) => setHemogram(e.target.value)}
                      placeholder="Hemogram"
                      className="bg-slate-950 border border-slate-700 rounded-xl p-3 h-44"
                    />
                    <textarea
                      value={biochemistry}
                      onChange={(e) => setBiochemistry(e.target.value)}
                      placeholder="Biyokimya"
                      className="bg-slate-950 border border-slate-700 rounded-xl p-3 h-44"
                    />
                  </div>
                  <textarea
                    value={xrayReport}
                    onChange={(e) => setXrayReport(e.target.value)}
                    placeholder="Röntgen raporu"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 h-24 mt-3"
                  />
                  <button
                    onClick={analyze}
                    disabled={loading || ocrLoading}
                    className="w-full mt-4 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black p-4 rounded-xl"
                  >
                    {loading ? "AI analiz ediyor..." : "AI Klinik Analiz Oluştur"}
                  </button>
                  <button
                    onClick={saveCase}
                    className="w-full mt-3 bg-slate-800 border border-slate-700 text-slate-200 font-bold p-4 rounded-xl"
                  >
                    Vakayı Kaydet
                  </button>
                </div>

                <div className="print-report-card rounded-2xl bg-slate-900 border border-slate-800 p-6">
                  <div className="flex items-center justify-between mb-5">
                    <h2 className="text-2xl font-bold">AI Rapor Paneli</h2>
                    <div className="no-print flex gap-2">
                      <button
                        onClick={copyReport}
                        className="text-xs bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-300"
                      >
                        Raporu Kopyala
                      </button>
                      <button
                        onClick={downloadPDF}
                        className="text-xs bg-cyan-400 text-slate-950 font-bold rounded-xl px-3 py-2"
                      >
                        PDF İndir
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
                    <div className="rounded-xl bg-slate-950 border border-slate-800 p-4">
                      <div className="text-xs text-slate-500">Hematoloji</div>
                      <div className="text-lg font-bold text-red-300 mt-1">
                        {riskSummary.hematology}
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-950 border border-slate-800 p-4">
                      <div className="text-xs text-slate-500">Kas Hasarı</div>
                      <div className="text-lg font-bold text-amber-300 mt-1">
                        {riskSummary.muscle}
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-950 border border-slate-800 p-4">
                      <div className="text-xs text-slate-500">Renal</div>
                      <div className="text-lg font-bold text-green-300 mt-1">{riskSummary.renal}</div>
                    </div>
                  </div>
                  <div className="mb-4 rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden">
                    <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                      <h3 className="font-bold">Anormal Parametreler</h3>
                      <span className="text-xs text-slate-500">Otomatik analiz</span>
                    </div>
                    <div className="divide-y divide-slate-800 text-sm">
                      <div className="grid grid-cols-5 gap-2 px-4 py-3 text-slate-400 font-semibold">
                        <div>Parametre</div>
                        <div>Değer</div>
                        <div>Referans</div>
                        <div>Durum</div>
                        <div>Klinik Anlam</div>
                      </div>
                      {abnormalRows.length === 0 && (
                        <div className="px-4 py-4 text-slate-500">Anormal parametre bulunamadı.</div>
                      )}
                      {abnormalRows.map((row, index) => (
                        <div key={index} className="grid grid-cols-5 gap-2 px-4 py-3">
                          <div className="font-semibold">{row[0]}</div>
                          <div>{row[1]}</div>
                          <div className="text-slate-400">{row[2]}</div>
                          <div
                            className={
                              row[3] === "Yüksek"
                                ? "text-red-300 font-bold"
                                : "text-amber-300 font-bold"
                            }
                          >
                            {row[3]}
                          </div>
                          <div className="text-slate-400">{row[4]}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  {!result && (
                    <div className="border border-dashed border-slate-700 rounded-2xl p-8 text-slate-500 min-h-[420px]">
                      Analiz sonucu burada gösterilecek.
                    </div>
                  )}
                  {result && (
                    <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden min-h-[420px]">
                      <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
                        <div>
                          <div className="text-xs text-cyan-300 font-semibold">
                            VetLabAI Klinik Karar Destek Raporu
                          </div>
                          <div className="text-lg font-bold mt-1">
                            {patientName ? `${patientName} • ` : ""}
                            {species || "Hasta"} • {age || "Yaş belirtilmedi"} yaş
                            {ownerName ? ` • Sahibi: ${ownerName}` : ""}
                          </div>
                        </div>

                        <div className="text-xs rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-200 px-3 py-1">
                          {riskSummary.generalRisk} Risk
                        </div>
                      </div>

                      <div className="p-5 leading-relaxed text-slate-200 text-sm space-y-2.5">
                        {result.split("\n").map((line, index) => renderScreenReportLine(line, index))}
                      </div>
                    </div>
                  )}
                  <div className="mt-4 rounded-xl bg-slate-950 border border-slate-800 p-4 text-xs text-slate-500">
                    Klinik uyarı: Bu sistem kesin tanı koymaz. Veteriner hekimin klinik değerlendirmesinin
                    yerine geçmez.
                  </div>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}