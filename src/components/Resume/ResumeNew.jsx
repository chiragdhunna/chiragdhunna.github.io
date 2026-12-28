import React, { useState, useEffect, useRef } from "react";
import { Container, Row } from "react-bootstrap";
import Button from "react-bootstrap/Button";
import ViceScene from "../Vice/ViceScene";
import { AiOutlineDownload } from "react-icons/ai";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/esm/Page/AnnotationLayer.css";

// Configure PDF.js worker (use explicit https)
const pdfjsVersion = pdfjs.version;
pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsVersion}/build/pdf.worker.min.js`;

// Resume PDF (stored in the repo's `public/` folder)

const MAX_PAGE_WIDTH = 1040;

function ResumeNew() {
  const containerRef = useRef(null);
  const [width, setWidth] = useState(0);
  const [pixelRatio, setPixelRatio] = useState(1);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [pdfData, setPdfData] = useState(null);
  const [renderFallback, setRenderFallback] = useState(false);

  // Use the local PDF stored in `public/resume/`.
  const pdf = "/resume/Chirag_Dhunna.pdf";

  useEffect(() => {
    const handleResize = () => {
      setWidth(Math.min(containerRef.current.clientWidth, MAX_PAGE_WIDTH));
      // Large screens zoom the page, so draw the PDF with more pixels there.
      const zoom = getComputedStyle(document.documentElement).getPropertyValue(
        "--page-zoom",
      );
      setPixelRatio((window.devicePixelRatio || 1) * (parseFloat(zoom) || 1));
    };
    window.addEventListener("resize", handleResize);
    handleResize(); // Set initial width

    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Fetch PDF as ArrayBuffer and pass bytes to react-pdf to avoid serving issues
  useEffect(() => {
    const controller = new AbortController();
    const loadPdf = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const res = await fetch(pdf, { signal: controller.signal });
        console.log(
          "Resume fetch status:",
          res.status,
          res.headers.get("content-type"),
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const buf = await res.arrayBuffer();
        // Log first bytes to help debug corrupt/HTML responses
        try {
          const header = new Uint8Array(buf).subarray(0, 8);
          console.log(
            "PDF header bytes:",
            Array.from(header)
              .map((b) => b.toString(16).padStart(2, "0"))
              .join(" "),
          );
        } catch (e) {
          console.warn("Could not read PDF header bytes", e);
        }
        setPdfData(buf);
      } catch (err) {
        if (err.name === "AbortError") return;
        console.error("Error fetching PDF:", err);
        setError("Error loading PDF. Please try again later.");
      } finally {
        setIsLoading(false);
      }
    };

    loadPdf();
    return () => controller.abort();
  }, [pdf]);

  const onDocumentLoadSuccess = () => {
    setIsLoading(false);
    setError(null);
    console.log("Document rendered successfully");
  };

  const onDocumentLoadError = (error) => {
    console.error("PDF Load Error:", error);
    setIsLoading(false);
    setError("Error loading PDF. Falling back to browser viewer.");
    setRenderFallback(true);
  };

  const handleDownload = async () => {
    try {
      const response = await fetch(pdf);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "Chirag_Dhunna.pdf";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Error downloading PDF:", err);
      alert("Failed to download PDF. Please try again.");
    }
  };

  return (
    <div>
      <Container fluid className="resume-section">
        <ViceScene />
        <Row style={{ justifyContent: "center", position: "relative" }}>
          <Button
            variant="primary"
            onClick={handleDownload}
            style={{ maxWidth: "250px" }}
          >
            <AiOutlineDownload />
            &nbsp;Download CV
          </Button>
        </Row>

        <Row className="resume">
          <div ref={containerRef} className="w-100" />
          {error ? (
            <div className="text-danger text-center mt-4">{error}</div>
          ) : (
            <div className="w-100 d-flex justify-content-center">
              {renderFallback ? (
                <div style={{ width: "100%" }}>
                  <object
                    data={pdf}
                    type="application/pdf"
                    width="100%"
                    height="800px"
                  >
                    <p>
                      Your browser does not support viewing PDFs inline. You can{" "}
                      <button
                        onClick={handleDownload}
                        style={{
                          background: "none",
                          border: "none",
                          color: "#0d6efd",
                          textDecoration: "underline",
                          cursor: "pointer",
                          padding: 0,
                        }}
                      >
                        download the PDF here
                      </button>
                      .
                    </p>
                  </object>
                </div>
              ) : (
                <Document
                  file={pdfData || pdf}
                  onLoadSuccess={onDocumentLoadSuccess}
                  onLoadError={onDocumentLoadError}
                  loading={
                    <div className="text-center mt-4">Loading PDF...</div>
                  }
                >
                  {isLoading || !width ? null : (
                    <Page
                      pageNumber={1}
                      width={width}
                      devicePixelRatio={pixelRatio}
                      renderAnnotationLayer={false}
                      renderTextLayer={false}
                    />
                  )}
                </Document>
              )}
            </div>
          )}
        </Row>

        <Row
          style={{
            justifyContent: "center",
            position: "relative",
            marginTop: "2rem",
          }}
        >
          <Button
            variant="primary"
            onClick={handleDownload}
            style={{ maxWidth: "250px" }}
          >
            <AiOutlineDownload />
            &nbsp;Download CV
          </Button>
        </Row>
      </Container>
    </div>
  );
}

export default ResumeNew;
