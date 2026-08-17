import { useState } from "react";
import { useDropzone } from "react-dropzone";
import { FaCloudUploadAlt, FaFilePdf, FaCheckCircle } from "react-icons/fa";
import toast from "react-hot-toast";

import api from "../services/api";

function UploadCard({ setFileName, setRecentFiles }) {
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState(false);

  const onDrop = async (acceptedFiles) => {
    if (!acceptedFiles || acceptedFiles.length === 0) {
      return;
    }

    const file = acceptedFiles[0];

    // Check PDF
    if (file.type !== "application/pdf") {
      toast.error("Please upload a PDF file.");
      return;
    }

    setUploading(true);
    setUploaded(false);

    try {
      // -----------------------------
      // Create FormData
      // -----------------------------
      const formData = new FormData();
      formData.append("file", file);

      // -----------------------------
      // Upload PDF
      // -----------------------------
      const res = await api.post("/upload", formData);

      console.log("Upload response:", res.data);

      // Backend filename
      const uploadedFileName = res.data?.filename || file.name;

      // -----------------------------
      // Current Document
      // -----------------------------
      setFileName(uploadedFileName);

      // -----------------------------
      // Update Recent Uploads
      // Immediately update UI
      // -----------------------------
      setRecentFiles((prev) => {
        const oldFiles = Array.isArray(prev) ? prev : [];

        // Remove duplicate
        const filtered = oldFiles.filter((item) => {
          const name = typeof item === "string" ? item : item?.filename;

          return name !== uploadedFileName;
        });

        // Add latest file at beginning
        return [uploadedFileName, ...filtered].slice(0, 6);
      });

      // -----------------------------
      // Upload success
      // -----------------------------
      setUploaded(true);

      toast.success("PDF uploaded successfully!");
    } catch (error) {
      console.error("Upload Error:", error.response?.data || error);

      const message = error.response?.data?.detail || "Upload failed!";

      toast.error(message);
    } finally {
      setUploading(false);
    }
  };

  // -----------------------------
  // Dropzone
  // -----------------------------
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      "application/pdf": [".pdf"],
    },
    disabled: uploading,
  });

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-lg p-8 transition-all">
      {/* Upload Area */}
      <div
        {...getRootProps()}
        className={`
          border-2
          border-dashed
          rounded-2xl
          p-10
          text-center
          cursor-pointer
          transition-all

          ${uploading ? "opacity-60 cursor-not-allowed" : ""}

          ${
            isDragActive
              ? "border-blue-500 bg-blue-50 dark:bg-slate-800"
              : "border-gray-300 dark:border-slate-700 hover:border-blue-500 hover:bg-gray-50 dark:hover:bg-slate-800"
          }
        `}
      >
        <input {...getInputProps()} />

        {/* Upload Icon */}
        <FaCloudUploadAlt
          className="
            text-6xl
            text-blue-600
            mx-auto
            mb-5
          "
        />

        {/* Title */}
        <h2
          className="
            text-2xl
            font-bold
            text-gray-700
            dark:text-white
          "
        >
          {isDragActive ? "Drop Your PDF Here" : "Upload Your PDF"}
        </h2>

        {/* Description */}
        <p
          className="
            text-gray-500
            dark:text-gray-400
            mt-3
          "
        >
          Drag & Drop your PDF here or click to browse.
        </p>

        {/* Uploading */}
        {uploading && (
          <div className="mt-6">
            <div className="flex justify-center items-center gap-3">
              <div
                className="
                  w-5
                  h-5
                  border-2
                  border-blue-600
                  border-t-transparent
                  rounded-full
                  animate-spin
                "
              />

              <p className="text-blue-600 font-semibold">Uploading PDF...</p>
            </div>
          </div>
        )}

        {/* Success */}
        {uploaded && !uploading && (
          <div
            className="
              mt-6
              flex
              justify-center
              items-center
              gap-3
              text-green-600
              dark:text-green-400
            "
          >
            <FaCheckCircle className="text-2xl" />

            <span className="font-semibold">PDF Uploaded Successfully</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default UploadCard;
