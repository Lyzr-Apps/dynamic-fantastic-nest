'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Send, Plus, ArrowDown } from 'lucide-react'

interface Message {
  id: string
  role: 'user' | 'bot'
  content: string
  timestamp: Date
  metadata?: {
    processing_time?: string
    context_used?: boolean
    message_count_in_history?: number
    tone?: string
    confidence?: number
  }
}

interface ChatResponse {
  response: string
  confidence: number
  metadata: {
    processing_time: string
    context_used: boolean
    message_count_in_history: number
    tone: string
  }
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [showScrollButton, setShowScrollButton] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Auto-adjust textarea height
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      const newHeight = Math.min(textareaRef.current.scrollHeight, 96)
      textareaRef.current.style.height = `${newHeight}px`
    }
  }, [input])

  // Handle scroll detection for button visibility
  const handleScroll = () => {
    if (messagesContainerRef.current) {
      const { scrollHeight, scrollTop, clientHeight } = messagesContainerRef.current
      const isScrolledUp = scrollHeight - scrollTop - clientHeight > 100
      setShowScrollButton(isScrolledUp)
    }
  }

  // Show welcome message on first load
  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          id: '0',
          role: 'bot',
          content: 'Hello! I\'m your Chat Assistant. How can I help you today?',
          timestamp: new Date(),
          metadata: {
            tone: 'friendly'
          }
        }
      ])
    }
  }, [])

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || loading) return

    setError(null)
    const userMessage = input.trim()
    setInput('')

    // Add user message
    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: userMessage,
      timestamp: new Date()
    }
    setMessages(prev => [...prev, userMsg])

    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }

    setLoading(true)

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage,
          agent_id: '6900a8431b450d08226c4190',
          user_id: 'chat-user',
          session_id: `session-${Date.now()}`
        })
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()

      if (data.success && data.response) {
        // Parse the response - it should already be parsed by the API
        const chatResponse = typeof data.response === 'string'
          ? JSON.parse(data.response)
          : data.response

        const botMsg: Message = {
          id: (Date.now() + 1).toString(),
          role: 'bot',
          content: chatResponse.response || 'Unable to generate response',
          timestamp: new Date(),
          metadata: chatResponse.metadata
            ? {
                processing_time: chatResponse.metadata.processing_time,
                context_used: chatResponse.metadata.context_used,
                message_count_in_history: chatResponse.metadata.message_count_in_history,
                tone: chatResponse.metadata.tone,
                confidence: chatResponse.confidence
              }
            : undefined
        }
        setMessages(prev => [...prev, botMsg])
      } else {
        setError('Failed to get response from agent')
      }
    } catch (err) {
      console.error('Chat error:', err)
      setError(err instanceof Error ? err.message : 'An error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const startNewChat = () => {
    setMessages([
      {
        id: '0',
        role: 'bot',
        content: 'Hello! I\'m your Chat Assistant. How can I help you today?',
        timestamp: new Date(),
        metadata: {
          tone: 'friendly'
        }
      }
    ])
    setInput('')
    setError(null)
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.focus()
    }
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900">Chat Assistant</h1>
        <Button
          onClick={startNewChat}
          variant="outline"
          size="sm"
          className="flex items-center gap-2 text-gray-700"
        >
          <Plus size={18} />
          New Chat
        </Button>
      </div>

      {/* Messages Container */}
      <div
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-6 py-6 space-y-4"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className="flex flex-col gap-1 max-w-xs lg:max-w-2xl">
              <div
                className={`px-4 py-3 rounded-lg ${
                  msg.role === 'user'
                    ? 'bg-blue-500 text-white rounded-br-none'
                    : 'bg-gray-300 text-gray-900 rounded-bl-none'
                }`}
              >
                <p className="break-words">{msg.content}</p>
              </div>
              <span className="text-xs text-gray-500 px-2">
                {msg.timestamp.toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </span>
              {msg.metadata && (
                <span className="text-xs text-gray-400 px-2">
                  {msg.metadata.confidence && `Confidence: ${(msg.metadata.confidence * 100).toFixed(0)}%`}
                  {msg.metadata.processing_time && ` • ${msg.metadata.processing_time}`}
                </span>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-gray-300 text-gray-900 px-4 py-3 rounded-lg">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-gray-600 rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-gray-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                <div className="w-2 h-2 bg-gray-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="flex justify-start">
            <Card className="bg-red-50 border-red-200 p-4 max-w-xs lg:max-w-2xl">
              <p className="text-red-800 text-sm mb-3">{error}</p>
              <Button
                onClick={() => setError(null)}
                size="sm"
                variant="outline"
                className="text-red-700 border-red-200 hover:bg-red-100"
              >
                Dismiss
              </Button>
            </Card>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Scroll to Bottom Button */}
      {showScrollButton && (
        <div className="flex justify-center pb-4">
          <Button
            onClick={scrollToBottom}
            size="sm"
            variant="outline"
            className="rounded-full p-2 text-blue-500 border-blue-300 hover:bg-blue-50"
          >
            <ArrowDown size={18} />
          </Button>
        </div>
      )}

      {/* Input Area */}
      <div className="bg-white border-t border-gray-200 px-6 py-4">
        <form onSubmit={sendMessage} className="flex gap-3 items-end">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                sendMessage(e as any)
              }
            }}
            placeholder="Type your message..."
            className="flex-1 resize-none border border-gray-300 rounded-lg px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent max-h-24"
            rows={1}
          />
          <Button
            type="submit"
            disabled={!input.trim() || loading}
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-3 rounded-lg flex items-center gap-2"
          >
            <Send size={18} />
          </Button>
        </form>
      </div>
    </div>
  )
}
