import React, { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';

interface BarcodeImageProps {
  value: string;
  height?: number;
  fontSize?: number;
  displayValue?: boolean;
  className?: string;
  lineColor?: string;
  background?: string;
}

const BarcodeImage: React.FC<BarcodeImageProps> = ({
  value,
  height = 60,
  fontSize = 11,
  displayValue = true,
  className,
  lineColor = '#000000',
  background = 'transparent',
}) => {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || !value) return;
    try {
      JsBarcode(svgRef.current, value, {
        format: 'CODE128',
        width: 2,
        height,
        fontSize,
        displayValue,
        margin: 4,
        background,
        lineColor,
        textMargin: 3,
        font: 'monospace',
      });
    } catch {
      // Silently fail for invalid barcode values
    }
  }, [value, height, fontSize, displayValue, lineColor, background]);

  return <svg ref={svgRef} className={className} />;
};

/**
 * Generates a CODE128 barcode as an inline SVG string — used for print HTML.
 */
export function generateBarcodeSVG(
  value: string,
  height = 60,
  fontSize = 11,
): string {
  try {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    JsBarcode(svg, value, {
      format: 'CODE128',
      width: 2,
      height,
      fontSize,
      displayValue: true,
      margin: 4,
      background: '#ffffff',
      lineColor: '#000000',
      textMargin: 3,
      font: 'monospace',
    });
    return svg.outerHTML;
  } catch {
    return '';
  }
}

export default BarcodeImage;
