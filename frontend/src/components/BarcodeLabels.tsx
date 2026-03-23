import React from 'react';
import { Document, Page, Text, View, StyleSheet, PDFViewer } from '@react-pdf/renderer';

const styles = StyleSheet.create({
  page: {
    padding: 30,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  label: {
    width: '48%',
    height: 120,
    border: '1px solid #000',
    padding: 10,
    flexDirection: 'column',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  sku: {
    fontSize: 8,
    color: '#666',
  },
  price: {
    fontSize: 12,
    fontWeight: 'bold',
    textAlign: 'right',
  },
  barcode: {
    fontSize: 14,
    fontFamily: 'Courier',
    textAlign: 'center',
    marginTop: 5,
    borderTop: '1px dashed #ccc',
    paddingTop: 5,
  }
});

interface LabelData {
  name: string;
  sku: string;
  price: number;
  barcode: string;
}

export const BarcodeLabelsPDF: React.FC<{ products: LabelData[] }> = ({ products }) => (
  <Document>
    <Page size="A4" style={styles.page}>
      {products.map((p, i) => (
        <View key={i} style={styles.label}>
          <View>
            <Text style={styles.title}>{p.name.substring(0, 30)}</Text>
            <Text style={styles.sku}>SKU: {p.sku}</Text>
          </View>
          <Text style={styles.price}>${p.price.toFixed(2)}</Text>
          <Text style={styles.barcode}>{p.barcode}</Text>
        </View>
      ))}
    </Page>
  </Document>
);

export const BarcodeLabelsViewer: React.FC<{ products: LabelData[] }> = ({ products }) => (
  <div className="w-full h-[600px] border border-border rounded-xl overflow-hidden shadow-lg">
    <PDFViewer width="100%" height="100%" showToolbar={true}>
      <BarcodeLabelsPDF products={products} />
    </PDFViewer>
  </div>
);
