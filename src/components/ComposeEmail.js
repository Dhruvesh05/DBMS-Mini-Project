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
    attachments: [],
  });

  const [loading, setLoading] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeFolder, setActiveFolder] = useState(null);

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

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files);
    setFormData((prev) => ({
      ...prev,
      attachments: [...prev.attachments, ...files],
    }));
  };

  const removeAttachment = (fileName) => {
    setFormData((prev) => ({
      ...prev,
      attachments: prev.attachments.filter((file) => file.name !== fileName),
    }));
  };

  const toggleDropdown = () => {
    setDropdownOpen((prev) => !prev);
    setActiveFolder(null);
  };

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

  const addEmail = (email) => {
    if (!formData.to.includes(email)) {
      setFormData((prev) => ({
        ...prev,
        to: [...prev.to, email],
      }));
    }
  };

  const removeEmail = (email) => {
    setFormData((prev) => ({
      ...prev,
      to: prev.to.filter((e) => e !== email),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const uploadedFiles = [];

      for (const file of formData.attachments) {
        if (file.size > 40 * 1024 * 1024) {
          throw new Error(`File ${file.name} exceeds 40MB limit`);
        }

        const ext = file.name.split(".").pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("pdfs")
          .upload(fileName, file);

        if (uploadError) throw new Error(uploadError.message);

        const { data } = supabase.storage.from("pdfs").getPublicUrl(fileName);
        uploadedFiles.push(data.publicUrl);
      }

      const response = await fetch("http://localhost:5000/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          from: formData.from,
          to: formData.to,
          subject: formData.subject,
          content: formData.content,
          attachments: uploadedFiles,
        }),
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Email sending failed");

      const { error: insertError } = await supabase.from("email_records").insert({
        from_user: formData.from,
        to_user: formData.to.join(", "),
        subject: formData.subject,
        content: formData.content,
        pdf_filename: uploadedFiles.join(", "),
        sent_date: formData.date,
      });

      if (insertError) throw new Error(insertError.message);

      showNotification("✅ Email sent and saved successfully!", "success");

      setFormData({
        from: "",
        to: [],
        date: new Date().toISOString().split("T")[0],
        subject: "",
        content: "",
        attachments: [],
      });
    } catch (err) {
      showNotification(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="compose-container">
        <h2 className="page-title">📧 Compose Professional Email</h2>
        <div className="card">
          <form onSubmit={handleSubmit}>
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

            <div className="form-group">
              <label>To</label>
              <div className="email-input-area">
                <div className="selected-emails">
                  {formData.to.map((email) => (
                    <span key={email} className="email-tag">
                      {email}
                      <button type="button" onClick={() => removeEmail(email)}>×</button>
                    </span>
                  ))}
                  <input
                    type="text"
                    placeholder="Type email or use dropdown..."
                    onKeyDown={handleManualEmailInput}
                  />
                  <button type="button" className="dropdown-toggle" onClick={toggleDropdown}>▾</button>
                </div>

                {dropdownOpen && (
                  <div className="dropdown-menu">
                    {!activeFolder ? (
                      Object.keys(emailOptions).map((folder) => (
                        <div key={folder} className="dropdown-item folder" onClick={() => setActiveFolder(folder)}>
                          📁 {folder}
                        </div>
                      ))
                    ) : (
                      <>
                        {emailOptions[activeFolder].map((email) => (
                          <div key={email} className="dropdown-item" onClick={() => addEmail(email)}>
                            ✉ {email}
                          </div>
                        ))}
                        <button type="button" className="back-btn" onClick={() => setActiveFolder(null)}>← Back</button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="form-group">
              <label>Date</label>
              <input type="date" name="date" value={formData.date} onChange={handleInputChange} required />
            </div>

            <div className="form-group">
              <label>Subject</label>
              <input type="text" name="subject" value={formData.subject} onChange={handleInputChange} required />
            </div>

            <div className="form-group">
              <label>Content</label>
              <textarea
                name="content"
                value={formData.content}
                onChange={handleInputChange}
                placeholder="Write your email content..."
                required
              />
            </div>

            <div className="form-group">
              <label>Attachments</label>
              <input
                type="file"
                multiple
                accept=".pdf,.docx,.xlsx,.jpg,.png"
                onChange={handleFileUpload}
              />
              <div className="file-list">
                {formData.attachments.map((file) => (
                  <div key={file.name} className="file-item">
                    📎 {file.name}
                    <button type="button" onClick={() => removeAttachment(file.name)}>×</button>
                  </div>
                ))}
              </div>
            </div>

            <button type="submit" disabled={loading} className="send-btn">
              {loading ? "Sending..." : "Send Email"}
            </button>
          </form>
        </div>
      </div>

      <style>{`
        .compose-container {
          max-width: 750px;
          margin: 30px auto;
          background: #fff;
          border-radius: 16px;
          padding: 30px 25px;
          box-shadow: 0 8px 28px rgba(0,0,0,0.1);
          font-family: "Poppins", sans-serif;
        }

        .page-title {
          text-align: center;
          margin-bottom: 30px;
          color: #222;
          font-size: 2rem;
          font-weight: 600;
        }

        .card form {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .form-group label {
          font-weight: 500;
          margin-bottom: 6px;
          color: #444;
        }

        input, textarea {
          padding: 12px 16px;
          border-radius: 12px;
          border: 1px solid #ccc;
          font-size: 15px;
          width: 100%;
          box-sizing: border-box;
          transition: border-color 0.2s, box-shadow 0.2s;
        }

        input:focus, textarea:focus {
          border-color: #0077ff;
          box-shadow: 0 0 5px rgba(0,119,255,0.3);
          outline: none;
        }

        textarea {
          resize: vertical;
          min-height: 120px;
        }

        .email-input-area {
          position: relative;
        }

        .selected-emails {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          align-items: center;
          border: 1px solid #ccc;
          border-radius: 12px;
          padding: 8px;
          background: #fefefe;
        }

        .email-tag {
          background: #e6f0ff;
          color: #0056d6;
          border-radius: 8px;
          padding: 4px 10px;
          font-size: 14px;
          display: flex;
          align-items: center;
        }

        .email-tag button {
          background: transparent;
          border: none;
          margin-left: 6px;
          color: #ff4d4f;
          font-size: 16px;
          cursor: pointer;
        }

        .dropdown-toggle {
          background: none;
          border: none;
          font-size: 18px;
          cursor: pointer;
          margin-left: 5px;
        }

        .dropdown-menu {
          position: absolute;
          top: 50px;
          left: 0;
          right: 0;
          background: #fff;
          border: 1px solid #ccc;
          border-radius: 12px;
          box-shadow: 0 4px 15px rgba(0,0,0,0.12);
          max-height: 250px;
          overflow-y: auto;
          animation: fadeIn 0.25s ease-in-out;
          z-index: 100;
        }

        .dropdown-item {
          padding: 10px 14px;
          cursor: pointer;
          transition: background 0.2s;
        }

        .dropdown-item:hover {
          background: #f0f7ff;
        }

        .folder {
          font-weight: 600;
          color: #333;
        }

        .back-btn {
          display: block;
          width: 100%;
          padding: 10px;
          background: #eaeaea;
          border: none;
          border-radius: 0 0 12px 12px;
          cursor: pointer;
          font-weight: 500;
        }

        .file-list {
          margin-top: 8px;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .file-item {
          background: #f5f7fa;
          border-radius: 10px;
          padding: 6px 12px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 14px;
          transition: background 0.2s;
        }

        .file-item:hover {
          background: #e8f0ff;
        }

        .file-item button {
          background: transparent;
          border: none;
          color: #ff4d4f;
          font-size: 16px;
          cursor: pointer;
        }

        .send-btn {
          background: #0077ff;
          color: white;
          padding: 14px;
          border: none;
          border-radius: 14px;
          font-size: 16px;
          cursor: pointer;
          transition: background 0.3s, transform 0.2s;
        }

        .send-btn:hover {
          background: #005cd1;
          transform: translateY(-2px);
        }

        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-6px);}
          to { opacity: 1; transform: translateY(0);}
        }

        @media (max-width: 768px) {
          .compose-container {
            padding: 20px 15px;
          }
          .page-title {
            font-size: 1.6rem;
          }
          input, textarea {
            font-size: 14px;
          }
        }
      `}</style>
    </>
  );
};

export default ComposeEmail;
