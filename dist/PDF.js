"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PDF = void 0;
const node_signpdf_1 = require("node-signpdf");
const pdf_lib_incremental_save_1 = require("pdf-lib-incremental-save");
const SIGNATURE_LENGTH = 15000;
const DEFAULT_BYTE_RANGE_PLACEHOLDER = "**********";
class PDF {
    constructor() {
        this.pdf = null;
        this.pdfBuffer = null;
        this.images = {};
        this.opacity = false;
    }
    loadFromBuffer(pdfBuffer) {
        return __awaiter(this, void 0, void 0, function* () {
            this.pdfBuffer = pdfBuffer;
            this.pdf = yield pdf_lib_incremental_save_1.PDFDocument.load(pdfBuffer, { updateMetadata: false });
        });
    }
    setPage(pageIndex) {
        this.pageIndex = pageIndex;
    }
    getPages() {
        return this.pdf.getPages();
    }
    setSigner(signer) {
        this.signer = signer;
    }
    addImage(name, data) {
        return __awaiter(this, void 0, void 0, function* () {
            this.images[name] = data;
        });
    }
    setOperators(operator) {
        this.operators = operator;
    }
    getPreparedPDF() {
        return __awaiter(this, void 0, void 0, function* () {
            yield this.updateDictionary();
            return this.preparedPdf.pdf;
        });
    }
    enableOpacity() {
        this.opacity = true;
    }
    getPdfBuffer() {
        return __awaiter(this, void 0, void 0, function* () {
            const modifiedPdfBytes1 = yield this.pdf.save({ useObjectStreams: false });
            return Buffer.from(modifiedPdfBytes1);
        });
    }
    updateDictionary() {
        return __awaiter(this, void 0, void 0, function* () {
            var _a;
            if (!this.pdf) {
                throw new Error("NO_PDF");
            }
            if (!this.signer) {
                throw new Error("NO_SIGNER");
            }
            const snapshot = this.pdf.takeSnapshot();
            const page = this.pdf.getPage((_a = this.pageIndex) !== null && _a !== void 0 ? _a : 0);
            const regular = yield this.pdf.embedFont(pdf_lib_incremental_save_1.StandardFonts.Helvetica, {
                subset: true,
            });
            const bold = yield this.pdf.embedFont(pdf_lib_incremental_save_1.StandardFonts.HelveticaBold, {
                subset: true,
            });
            const signatureDate = new Date();
            const IMGObjs = {};
            for (let key of Object.keys(this.images)) {
                const imageBuffer = this.images[key];
                const imageBytes = yield this.pdf.embedPng(imageBuffer);
                IMGObjs[key] = imageBytes.ref;
            }
            snapshot.markRefForSave(page.ref);
            const signatureDict = this.pdf.context.obj({
                Type: "Sig",
                Filter: "Adobe.PPKLite",
                SubFilter: "adbe.pkcs7.detached",
                ByteRange: [
                    0,
                    DEFAULT_BYTE_RANGE_PLACEHOLDER,
                    DEFAULT_BYTE_RANGE_PLACEHOLDER,
                    DEFAULT_BYTE_RANGE_PLACEHOLDER,
                ],
                Contents: pdf_lib_incremental_save_1.PDFHexString.of("0".repeat(SIGNATURE_LENGTH)),
                Reason: pdf_lib_incremental_save_1.PDFString.of(this.signer.reason),
                M: pdf_lib_incremental_save_1.PDFString.fromDate(signatureDate),
            });
            const signatureDictRef = this.pdf.context.register(signatureDict);
            const signatureIndex = this.pdf.getForm().getFields().length + 1;
            const widgetDict = this.pdf.context.obj({
                Type: pdf_lib_incremental_save_1.PDFName.of("Annot"),
                Subtype: pdf_lib_incremental_save_1.PDFName.of("Widget"),
                FT: pdf_lib_incremental_save_1.PDFName.of("Sig"),
                Rect: [
                    this.signer.x,
                    this.signer.y,
                    this.signer.x + this.signer.width,
                    this.signer.y + this.signer.height,
                ],
                V: signatureDictRef,
                T: pdf_lib_incremental_save_1.PDFString.of(`Signature${signatureIndex}`),
                F: pdf_lib_incremental_save_1.PDFNumber.of(4),
                P: page.ref,
            });
            const widgetDictRef = this.pdf.context.register(widgetDict);
            const context = widgetDict.context;
            const rectArray = widgetDict.lookup(pdf_lib_incremental_save_1.PDFName.of("Rect"), pdf_lib_incremental_save_1.PDFArray);
            const [x1, y1, x2, y2] = rectArray
                .asArray()
                .map((n) => n.asNumber());
            const width = x2 - x1;
            const height = y2 - y1;
            let Resources = {};
            const XObject = context.obj(IMGObjs);
            Resources["XObject"] = XObject;
            const Font = context.obj({ Regular: regular.ref, Bold: bold.ref });
            Resources["Font"] = Font;
            if (this.opacity) {
                const gsDict = this.pdf.context.obj({
                    Type: "ExtGState",
                    ca: 0.5,
                    CA: 0.5,
                });
                const gsRef = this.pdf.context.register(gsDict);
                const ExtGState = this.pdf.context.obj({ Opacity: gsRef });
                Resources["ExtGState"] = ExtGState;
            }
            const regularFont = {
                name: pdf_lib_incremental_save_1.PDFName.of("Regular"),
                font: regular,
            };
            const boldFont = {
                name: pdf_lib_incremental_save_1.PDFName.of("Bold"),
                font: bold,
            };
            const appearanceStream = context.formXObject(this.operators(regularFont, boldFont), {
                Resources,
                BBox: context.obj([0, 0, width, height]),
                Matrix: context.obj([1, 0, 0, 1, 0, 0]),
            });
            const appearanceRef = context.register(appearanceStream);
            widgetDict.set(pdf_lib_incremental_save_1.PDFName.of("AP"), context.obj({ N: appearanceRef }));
            const oldAnnots = page.node.lookupMaybe(pdf_lib_incremental_save_1.PDFName.of("Annots"), pdf_lib_incremental_save_1.PDFArray);
            const annots = pdf_lib_incremental_save_1.PDFArray.withContext(context);
            if (oldAnnots)
                oldAnnots.asArray().forEach((ref) => annots.push(ref));
            annots.push(widgetDictRef);
            page.node.set(pdf_lib_incremental_save_1.PDFName.of("Annots"), annots);
            let acroForm;
            let oldAcro = this.pdf.catalog.lookupMaybe(pdf_lib_incremental_save_1.PDFName.of("AcroForm"), pdf_lib_incremental_save_1.PDFDict);
            if (oldAcro) {
                acroForm = context.obj({});
                oldAcro.keys().forEach((key) => acroForm.set(key, oldAcro.get(key)));
            }
            else {
                acroForm = context.obj({ SigFlags: pdf_lib_incremental_save_1.PDFNumber.of(3) });
            }
            const keyFields = pdf_lib_incremental_save_1.PDFName.of("Fields");
            const newFields = pdf_lib_incremental_save_1.PDFArray.withContext(context);
            const oldFields = acroForm.lookupMaybe(keyFields, pdf_lib_incremental_save_1.PDFArray);
            if (oldFields)
                oldFields.asArray().forEach((ref) => newFields.push(ref));
            newFields.push(widgetDictRef);
            acroForm.set(keyFields, newFields);
            const catalogRef = this.pdf.context.getObjectRef(this.pdf.catalog);
            const catalogDict = this.pdf.context.lookup(catalogRef, pdf_lib_incremental_save_1.PDFDict);
            catalogDict.set(pdf_lib_incremental_save_1.PDFName.of("AcroForm"), acroForm);
            snapshot.markRefsForSave([catalogRef, appearanceRef]);
            this.pdf.context.pdfFileDetails.useObjectStreams = false;
            const incrementalBytes = yield this.pdf.saveIncremental(snapshot);
            const incrementalPdf = Buffer.concat([this.pdfBuffer, incrementalBytes]);
            this.preparedPdf = node_signpdf_1.SignPdf.preparePdfForSigning(incrementalPdf);
        });
    }
    sign(apiSignatures) {
        return __awaiter(this, void 0, void 0, function* () {
            if (!this.pdf && !this.pdfBuffer) {
                throw new Error("NO_PDF");
            }
            const signer = new node_signpdf_1.SignPdf();
            for (const hash of apiSignatures.hashes) {
                const signature = hash.content;
                const signedPdfBuffer = signer.sign(this.preparedPdf.pdf, Buffer.from(signature, "base64"), this.preparedPdf.placeholderLength, this.preparedPdf.byteRange1);
                return signedPdfBuffer;
            }
        });
    }
}
exports.PDF = PDF;
