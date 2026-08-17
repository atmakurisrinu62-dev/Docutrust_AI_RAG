import { useEffect, useState } from "react";
import {
  FaSearch,
  FaTrash,
  FaFilePdf,
  FaHistory,
  FaEllipsisV,
  FaEye,
  FaEdit,
  FaDownload,
} from "react-icons/fa";
import toast from "react-hot-toast";
import api from "../services/api";

function HistorySidebar({ chats = [], onSelect, setHistory }) {
  const [search, setSearch] = useState("");
  const [documents, setDocuments] = useState([]);
  const [openMenu, setOpenMenu] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [loading, setLoading] = useState(false);

  // =========================================================
  // GET DOCUMENTS
  // =========================================================

  const fetchDocuments = async () => {
    try {
      setLoading(true);

      const res = await api.get("/documents");

      console.log("Documents:", res.data);

      setDocuments(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error("Fetch documents error:", error);

      if (error.response?.status === 401) {
        toast.error("Please login again.");
      } else {
        toast.error("Failed to load documents.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  // =========================================================
  // SEARCH CHAT
  // =========================================================

  const filteredChats = chats.filter((chat) =>
    chat.question?.toLowerCase().includes(search.toLowerCase()),
  );

  // =========================================================
  // OPEN PDF
  // =========================================================

  const openPdf = (document) => {
    try {
      const filename = document.filename;

      const url = `http://127.0.0.1:8000/uploads/${encodeURIComponent(
        filename,
      )}`;

      window.open(url, "_blank");

      setOpenMenu(null);
    } catch (error) {
      console.error(error);
      toast.error("Unable to open PDF.");
    }
  };

  // =========================================================
  // DOWNLOAD PDF
  // =========================================================

  const downloadPdf = (document) => {
    try {
      const filename = document.filename;

      const url = `http://127.0.0.1:8000/uploads/${encodeURIComponent(
        filename,
      )}`;

      const link = window.document.createElement("a");

      link.href = url;
      link.download = filename;

      window.document.body.appendChild(link);

      link.click();

      window.document.body.removeChild(link);

      setOpenMenu(null);
    } catch (error) {
      console.error(error);
      toast.error("Download failed.");
    }
  };

  // =========================================================
  // START RENAME
  // =========================================================

  const startRename = (document) => {
    setEditingId(document.id);

    // Remove .pdf from input
    const nameWithoutExtension = document.filename.replace(/\.pdf$/i, "");

    setEditName(nameWithoutExtension);

    setOpenMenu(null);
  };

  // =========================================================
  // RENAME DOCUMENT
  // =========================================================

  const renameDocument = async (documentId) => {
    const trimmedName = editName.trim();

    if (!trimmedName) {
      toast.error("File name cannot be empty.");
      return;
    }

    let newFilename = trimmedName;

    if (!newFilename.toLowerCase().endsWith(".pdf")) {
      newFilename += ".pdf";
    }

    try {
      // IMPORTANT:
      // Backend expects JSON:
      // {
      //   "filename": "newname.pdf"
      // }

      const res = await api.put(`/documents/${documentId}`, {
        filename: newFilename,
      });

      console.log("Rename response:", res.data);

      // Update frontend immediately
      setDocuments((prev) =>
        prev.map((doc) =>
          doc.id === documentId
            ? {
                ...doc,
                filename: newFilename,
              }
            : doc,
        ),
      );

      setEditingId(null);
      setEditName("");

      toast.success("PDF renamed successfully.");
    } catch (error) {
      console.error("Rename error:", error);

      console.log("Backend response:", error.response?.data);

      if (error.response?.status === 404) {
        toast.error("Document not found.");
      } else if (error.response?.status === 422) {
        toast.error("Invalid file name.");
      } else {
        toast.error("Rename failed.");
      }
    }
  };

  // =========================================================
  // DELETE DOCUMENT
  // =========================================================

  const deleteDocument = async (documentId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this document?",
    );

    if (!confirmDelete) {
      return;
    }

    try {
      await api.delete(`/documents/${documentId}`);

      // Remove immediately from UI
      setDocuments((prev) =>
        prev.filter((document) => document.id !== documentId),
      );

      setOpenMenu(null);

      toast.success("Document deleted successfully.");
    } catch (error) {
      console.error("Delete error:", error);

      console.log("Backend response:", error.response?.data);

      if (error.response?.status === 404) {
        toast.error("Document not found.");
      } else {
        toast.error("Delete failed.");
      }
    }
  };

  // =========================================================
  // DELETE CHAT
  // =========================================================

  const deleteChat = (index) => {
    const updated = chats.filter((_, i) => i !== index);

    if (setHistory) {
      setHistory(updated);
    }
  };

  // =========================================================
  // CLOSE MENU WHEN CLICKING OUTSIDE
  // =========================================================

  useEffect(() => {
    const closeMenu = () => {
      setOpenMenu(null);
    };

    window.addEventListener("click", closeMenu);

    return () => {
      window.removeEventListener("click", closeMenu);
    };
  }, []);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-lg p-5 h-[760px] overflow-y-auto border border-gray-200 dark:border-slate-700">
      {/* =====================================================
          HEADER
      ====================================================== */}

      <div className="flex items-center gap-3 mb-5">
        <FaHistory className="text-blue-600 text-xl" />

        <h2 className="text-xl font-bold dark:text-white">History</h2>
      </div>

      {/* =====================================================
          SEARCH
      ====================================================== */}

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search chats..."
        className="w-full mb-5 px-4 py-3 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
      />

      {/* =====================================================
          RECENT UPLOADS
      ====================================================== */}

      <div className="mb-7">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold dark:text-white">📂 Recent Uploads</h3>

          <button
            onClick={fetchDocuments}
            className="text-xs text-blue-600 hover:text-blue-800"
          >
            Refresh
          </button>
        </div>

        {/* Loading */}

        {loading && (
          <p className="text-sm text-gray-500">Loading documents...</p>
        )}

        {/* No files */}

        {!loading && documents.length === 0 && (
          <p className="text-sm text-gray-500">No uploaded files</p>
        )}

        {/* Documents */}

        {!loading &&
          documents.map((document) => (
            <div
              key={document.id}
              className="relative flex items-center gap-3 bg-slate-100 dark:bg-slate-800 rounded-xl p-3 mb-2 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
            >
              {/* PDF ICON */}

              <FaFilePdf className="text-red-500 text-lg flex-shrink-0" />

              {/* FILE / EDIT */}

              {editingId === document.id ? (
                <div className="flex-1 flex items-center gap-2">
                  <input
                    autoFocus
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        renameDocument(document.id);
                      }

                      if (e.key === "Escape") {
                        setEditingId(null);
                        setEditName("");
                      }
                    }}
                    className="flex-1 min-w-0 px-2 py-1 rounded-lg border border-blue-400 dark:bg-slate-700 dark:text-white outline-none"
                  />

                  <button
                    onClick={() => renameDocument(document.id)}
                    className="text-green-600 font-semibold text-sm"
                  >
                    Save
                  </button>

                  <button
                    onClick={() => {
                      setEditingId(null);
                      setEditName("");
                    }}
                    className="text-red-500 text-sm"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <span
                  className="text-sm dark:text-white truncate flex-1 cursor-pointer"
                  title={document.filename}
                  onClick={() => openPdf(document)}
                >
                  {document.filename}
                </span>
              )}

              {/* =================================================
                  THREE DOT MENU
              ================================================== */}

              {editingId !== document.id && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();

                    setOpenMenu(openMenu === document.id ? null : document.id);
                  }}
                  className="p-2 rounded-lg hover:bg-gray-300 dark:hover:bg-slate-600 text-gray-600 dark:text-gray-300"
                >
                  <FaEllipsisV />
                </button>
              )}

              {/* =================================================
                  DROPDOWN
              ================================================== */}

              {openMenu === document.id && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute right-2 top-12 z-50 w-40 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden"
                >
                  {/* OPEN */}

                  <button
                    onClick={() => openPdf(document)}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-gray-100 dark:hover:bg-slate-800 dark:text-white"
                  >
                    <FaEye className="text-blue-500" />
                    Open
                  </button>

                  {/* RENAME */}

                  <button
                    onClick={() => startRename(document)}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-gray-100 dark:hover:bg-slate-800 dark:text-white"
                  >
                    <FaEdit className="text-yellow-500" />
                    Rename
                  </button>

                  {/* DOWNLOAD */}

                  <button
                    onClick={() => downloadPdf(document)}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-gray-100 dark:hover:bg-slate-800 dark:text-white"
                  >
                    <FaDownload className="text-green-500" />
                    Download
                  </button>

                  {/* DELETE */}

                  <button
                    onClick={() => deleteDocument(document.id)}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-950"
                  >
                    <FaTrash />
                    Delete
                  </button>
                </div>
              )}
            </div>
          ))}
      </div>

      {/* =====================================================
          CHAT COUNT
      ====================================================== */}

      <p className="text-gray-500 text-sm mb-4">
        Total Chats : {filteredChats.length}
      </p>

      {/* =====================================================
          CHAT HISTORY
      ====================================================== */}

      {filteredChats.length === 0 ? (
        <p className="text-gray-500">No Chats Found</p>
      ) : (
        filteredChats.map((chat, index) => (
          <div
            key={index}
            className="bg-slate-50 dark:bg-slate-800 rounded-2xl p-4 mb-4 border border-gray-200 dark:border-slate-700 transition hover:shadow-lg"
          >
            {/* QUESTION */}

            <h3 className="font-semibold line-clamp-2 dark:text-white">
              {chat.question}
            </h3>

            {/* ANSWER */}

            <p className="text-sm text-gray-600 dark:text-gray-300 mt-2 line-clamp-2">
              {chat.answer}
            </p>

            {/* ACTIONS */}

            <div className="flex justify-between mt-4">
              <button
                onClick={() => onSelect && onSelect(chat)}
                className="flex items-center gap-2 text-blue-600 hover:text-blue-800"
              >
                <FaSearch />
                Source
              </button>

              <button
                onClick={() => deleteChat(index)}
                className="text-red-500 hover:text-red-700"
              >
                <FaTrash />
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export default HistorySidebar;
