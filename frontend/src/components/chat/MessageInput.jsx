import React, { useId, useState } from 'react';

/**
 * MessageInput: form to send text messages.
 * Will be extended later to support image and voice note uploads.
 */
export function MessageInput({
  onSendMessage,
  onSendImage,
  disabled = false,
  isUploadingImage = false,
}) {
  const [text, setText] = useState('');
  const fileInputId = useId();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (text.trim()) {
      onSendMessage(text);
      setText('');
    }
  };

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';

    if (!file || !onSendImage) {
      return;
    }

    await onSendImage(file);
  };

  return (
    <form onSubmit={handleSubmit} style={styles.form}>
      <input
        id={fileInputId}
        type="file"
        accept="image/*"
        onChange={handleImageChange}
        disabled={disabled || isUploadingImage}
        style={styles.hiddenInput}
      />
      <label
        htmlFor={fileInputId}
        style={{
          ...styles.imageButton,
          opacity: disabled || isUploadingImage ? 0.6 : 1,
          cursor: disabled || isUploadingImage ? 'not-allowed' : 'pointer',
        }}
      >
        {isUploadingImage ? (
          'Uploading...'
        ) : (
          <>
            <svg width="18" height="14" viewBox="0 0 20 16" fill="none" xmlns="http://www.w3.org/2000/svg" style={{marginRight:8}}>
              <path d="M1 3C1 2.44772 1.44772 2 2 2H18C18.5523 2 19 2.44772 19 3V13C19 13.5523 18.5523 14 18 14H2C1.44772 14 1 13.5523 1 13V3Z" stroke="#0084ff" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M5 9L8 6L11 9L15 5" stroke="#0084ff" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M6.5 6.5C6.5 6.77614 6.27614 7 6 7C5.72386 7 5.5 6.77614 5.5 6.5C5.5 6.22386 5.72386 6 6 6C6.27614 6 6.5 6.22386 6.5 6.5Z" fill="#0084ff"/>
            </svg>
            Image
          </>
        )}
      </label>
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        disabled={disabled}
        placeholder="Type a message..."
        style={styles.input}
      />
      <button
        type="submit"
        disabled={disabled || !text.trim()}
        style={{
          ...styles.button,
          opacity: disabled || !text.trim() ? 0.6 : 1,
          cursor: disabled || !text.trim() ? 'not-allowed' : 'pointer',
        }}
      >
        Send
      </button>
    </form>
  );
}

const styles = {
  form: {
    display: 'flex',
    gap: '0.8rem',
    padding: '0',
    borderTop: 'none',
    background: 'transparent',
  },
  hiddenInput: {
    display: 'none',
  },
  imageButton: {
    padding: '0.8rem 1.2rem',
    background: '#ffffff',
    color: '#0084ff',
    border: '2px solid #e0e6ed',
    borderRadius: '20px',
    fontSize: '0.9rem',
    fontWeight: '700',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: '100px',
    boxShadow: '0 2px 8px rgba(0, 132, 255, 0.1)',
  },
  input: {
    flex: 1,
    padding: '0.9rem 1.2rem',
    border: '2px solid #e0e6ed',
    borderRadius: '20px',
    fontSize: '0.95rem',
    fontFamily: 'inherit',
    background: '#ffffff',
    transition: 'all 0.3s ease',
    boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
  },
  button: {
    padding: '0.8rem 1.6rem',
    background: 'linear-gradient(135deg, #0084ff 0%, #0063d8 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '20px',
    fontSize: '0.95rem',
    fontWeight: '700',
    cursor: 'pointer',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    boxShadow: '0 6px 20px rgba(0, 132, 255, 0.3)',
  },
};
