import React, { useState } from "react";
import { supabase } from "../services/supabase";
import { showNotification } from "../utils/notifications";

const ComposeEmail = () => {
  const [formData, setFormData] = useState({
    from: "",
    to: [],
    date: new Date().toISOString().split("T")[0],
    subject: "",
    content: "",
    pdfFile: null,
  });

  const [loading, setLoading] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeFolder, setActiveFolder] = useState(null);

  // 📁 Predefined email folders
  const emailOptions = {
    Principal: ["Principal-1@kkwagh.edu.in"],
    HOD: [
      "dkpatil370123@kkwagh.edu.in",
      "dapagar370123@kkwagh.edu.in",
      "dhruveshpatil7777@gmail.com",
    ],
    Dean: [
      "Dean-1@kkwagh.edu.in",
      "Dean-2@kkwagh.edu.in",
      "Dean-3@kkwagh.edu.in",
      "Dean-4@kkwagh.edu.in",
      "Dean-5@kkwagh.edu.in",
      "Dean-6@kkwagh.edu.in",
      "Dean-7@kkwagh.edu.in",
    ],
  };

  // 📦 Input Handlers
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileUpload = (e) => {
    setFormData((prev) => ({ ...prev, pdfFile: e.target.files[0] }));
  };

  const toggleDropdown = () => {
    setDropdownOpen((prev) => !prev);
    setActiveFolder(null);
  };

  // ✉ Add manually typed email
  const handleManualEmailInput = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const newEmail = e.target.value.trim().replace(",", "");
      if (newEmail && !formData.to.includes(newEmail)) {
        setFormData((prev) => ({
          ...prev,
          to: [...prev.to, newEmail],
        }));
      }
      e.target.value = "";
    }
  };

  // 📥 Add from folder or dropdown
  const addEmail = (email) => {
    if (!formData.to.includes(email)) {
      setFormData((prev) => ({
        ...prev,
        to: [...prev.to, email],
      }));
    }
  };

  // ❌ Remove selected email
  const removeEmail = (email) => {
    setFormData((prev) => ({
      ...prev,
      to: prev.to.filter((e) => e !== email),
    }));
  };

  // 📤 Submit Email
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      let pdfUrl = null;

      // Upload PDF to Supabase (if attached)
      if (formData.pdfFile) {
        if (formData.pdfFile.size > 40 * 1024 * 1024)
          throw new Error("File size exceeds 40MB");

        const ext = formData.pdfFile.name.split(".").pop();
        const fileName = `${Date.now()}-${Math.random()
          .toString(36)
          .substring(2)}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("pdfs")
          .upload(fileName, formData.pdfFile);

        if (uploadError) throw new Error(uploadError.message);

        const { data } = supabase.storage.from("pdfs").getPublicUrl(fileName);
        pdfUrl = data.publicUrl;
      }

      // Send Email via backend API
      const response = await fetch("http://localhost:5000/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          from: formData.from,
          to: formData.to,
          subject: formData.subject,
          content: formData.content,
          pdfUrl,
        }),
      });

      const result = await response.json();
      if (!response.ok)
        throw new Error(result.message || "Email sending failed");

      // Save record in Supabase DB
      const { error: insertError } = await supabase.from("email_records").insert({
        from_user: formData.from,
        to_user: formData.to.join(", "),
        subject: formData.subject,
        content: formData.content,
        pdf_filename: pdfUrl,
        sent_date: formData.date,
      });

      if (insertError) throw new Error(insertError.message);

      showNotification("✅ Email sent and saved successfully!", "success");

      // Reset form
      setFormData({
        from: "",
        to: [],
        date: new Date().toISOString().split("T")[0],
        subject: "",
        content: "",
        pdfFile: null,
      });
    } catch (err) {
      showNotification(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  // 🎨 UI
  return (
    <div className="page active">
      <h2 className="page-title">Compose Professional Email</h2>
      <div className="card">
        <form onSubmit={handleSubmit}>
          {/* FROM */}
          <div className="form-group">
            <label>From</label>
            <input
              type="email"
              name="from"
              value={formData.from}
              onChange={handleInputChange}
              placeholder="Sender's email"
              required
            />
          </div>

          {/* TO */}
          <div className="form-group">
            <label>To</label>
            <div className="email-input-container">
              <div className="selected-emails">
                {formData.to.map((email) => (
                  <span key={email} className="email-chip">
                    {email}
                    <button
                      type="button"
                      className="remove-btn"
                      onClick={() => removeEmail(email)}
                    >
                      ×
                    </button>
                  </span>
                ))}

                <input
                  type="text"
                  className="email-input"
                  placeholder="Type or select recipient..."
                  onKeyDown={handleManualEmailInput}
                />

                <button
                  type="button"
                  className="dropdown-btn"
                  onClick={toggleDropdown}
                >
                  ▾
                </button>
              </div>

              {/* Dropdown Menu */}
              {dropdownOpen && (
                <div className="dropdown-menu">
                  {!activeFolder ? (
                    Object.keys(emailOptions).map((folder) => (
                      <div
                        key={folder}
                        className="dropdown-item folder"
                        onClick={() => setActiveFolder(folder)}
                      >
                        📁 {folder}
                      </div>
                    ))
                  ) : (
                    <>
                      {emailOptions[activeFolder].map((email) => (
                        <div
                          key={email}
                          className="dropdown-item"
                          onClick={() => addEmail(email)}
                        >
                          ✉ {email}
                        </div>
                      ))}
                      <button
                        type="button"
                        className="back-btn"
                        onClick={() => setActiveFolder(null)}
                      >
                        ← Back
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Date */}
          <div className="form-group">
            <label>Date</label>
            <input
              type="date"
              name="date"
              value={formData.date}
              onChange={handleInputChange}
              required
            />
          </div>

          {/* Subject */}
          <div className="form-group">
            <label>Subject</label>
            <input
              type="text"
              name="subject"
              value={formData.subject}
              onChange={handleInputChange}
              required
            />
          </div>

          {/* Content */}
          <div className="form-group">
            <label>Content</label>
            <textarea
              name="content"
              value={formData.content}
              onChange={handleInputChange}
              required
            />
          </div>

          {/* PDF Upload */}
          <div className="form-group">
            <label>Upload PDF</label>
            <input type="file" accept=".pdf" onChange={handleFileUpload} />
          </div>

          <button type="submit" disabled={loading}>
            {loading ? "Sending..." : "Send Email"}
          </button>
        </form>
      </div>

      {/* Inline minimal CSS for smooth UI */}
      <style>{`
        .email-input-container {
          position: relative;
        }
        .selected-emails {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          align-items: center;
          border: 1px solid #ccc;
          border-radius: 6px;
          padding: 6px;
        }
        .email-chip {
          background: #e3f2fd;
          color: #0d47a1;
          padding: 4px 8px;
          border-radius: 12px;
          font-size: 13px;
          display: flex;
          align-items: center;
        }
        .remove-btn {
          border: none;
          background: none;
          color: #1976d2;
          cursor: pointer;
          margin-left: 4px;
        }
        .email-input {
          border: none;
          outline: none;
          flex: 1;
          min-width: 150px;
        }
        .dropdown-btn {
          border: none;
          background: #f1f1f1;
          cursor: pointer;
          font-size: 16px;
          margin-left: auto;
          padding: 4px 8px;
          border-radius: 4px;
        }
        .dropdown-menu {
          position: absolute;
          top: 100%;
          left: 0;
          background: white;
          border: 1px solid #ccc;
          border-radius: 6px;
          width: 100%;
          z-index: 10;
          margin-top: 4px;
          padding: 6px 0;
        }
        .dropdown-item {
          padding: 6px 10px;
          cursor: pointer;
        }
        .dropdown-item:hover {
          background: #e3f2fd;
        }
        .back-btn {
          background: #f5f5f5;
          border: none;
          width: 100%;
          padding: 6px;
          cursor: pointer;
          border-top: 1px solid #ccc;
        }
      `}</style>
    </div>
  );
};

export default ComposeEmail;
