export type Student = { id: string; name: string; admission: string; className: string; session: string; term: string; fees: number; paid: number; previousOutstanding: number }
export type Payment = { receipt: string; studentId: string; amount: number; method: 'Bank Transfer' | 'Bank Deposit'; date: string; reference?: string; notes?: string; session: string; term: string }
export const students: Student[] = [
  { id: '1', name: 'Amara Okafor', admission: 'NPS/24/001', className: 'JSS 2', session: '2026/2027', term: 'First Term', fees: 185000, paid: 120000, previousOutstanding: 0 },
  { id: '2', name: 'Yusuf Bello', admission: 'NPS/24/014', className: 'Primary 5', session: '2026/2027', term: 'First Term', fees: 145000, paid: 90000, previousOutstanding: 15000 },
  { id: '3', name: 'Chiamaka Eze', admission: 'NPS/24/027', className: 'JSS 1', session: '2026/2027', term: 'First Term', fees: 185000, paid: 0, previousOutstanding: 0 },
  { id: '4', name: 'Daniel Adeyemi', admission: 'NPS/24/031', className: 'Primary 3', session: '2026/2027', term: 'First Term', fees: 125000, paid: 125000, previousOutstanding: 0 },
]
export const payments: Payment[] = [
  { receipt: 'NPS-2026-0084', studentId: '1', amount: 65000, method: 'Bank Transfer', date: '2026-09-18', session: '2026/2027', term: 'First Term', reference: 'TRF-8841' },
  { receipt: 'NPS-2026-0083', studentId: '2', amount: 40000, method: 'Bank Deposit', date: '2026-09-18', session: '2026/2027', term: 'First Term' },
  { receipt: 'NPS-2026-0082', studentId: '2', amount: 75000, method: 'Bank Transfer', date: '2026-09-17', session: '2025/2026', term: 'Third Term' },
]
export const naira = (value: number) => `₦${value.toLocaleString('en-NG')}`
export const balance = (student: Student) => Math.max(0, student.fees - student.paid)
export const formatDate = (value: string) => new Date(`${value}T12:00:00`).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })
export const studentForPayment = (payment: Payment) => students.find((student) => student.id === payment.studentId)!
export const makeReceipt = () => `NPS-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 8999))}`
export const today = () => new Date().toISOString().slice(0, 10)
export const initials = (name: string) => name.split(' ').map((part) => part[0]).join('')
export const methods = ['Bank Transfer', 'Bank Deposit'] as const
export const terms = ['First Term', 'Second Term', 'Third Term'] as const
export const sessions = ['2026/2027', '2025/2026'] as const
export const paymentForStudent = (studentId: string) => payments.filter((payment) => payment.studentId === studentId).reduce((sum, payment) => sum + payment.amount, 0)
export const currentBalance = (student: Student) => Math.max(0, balance(student) - paymentForStudent(student.id))
export const paymentStudentName = (payment: Payment) => studentForPayment(payment)?.name ?? 'Unknown student'
export const paymentClass = (payment: Payment) => studentForPayment(payment)?.className ?? '—'
export const paymentAdmission = (payment: Payment) => studentForPayment(payment)?.admission ?? '—'
export const paymentStudent = (payment: Payment) => studentForPayment(payment)
export const withPayment = (list: Payment[], payment: Payment) => [payment, ...list]
export const studentBalanceAfter = (student: Student, amount: number) => Math.max(0, currentBalance(student) - amount)
export const isValidAmount = (value: number, student: Student) => Number.isFinite(value) && value > 0 && value <= currentBalance(student)
export const studentSearchText = (student: Student) => `${student.name} ${student.admission} ${student.className}`.toLowerCase()
export const paymentSearchText = (payment: Payment) => `${payment.receipt} ${paymentStudentName(payment)} ${paymentAdmission(payment)} ${paymentClass(payment)}`.toLowerCase()
export const dateRangeStart = (filter: string) => { const date = new Date(); if (filter === 'Today') return date.toISOString().slice(0, 10); if (filter === 'This Week') { date.setDate(date.getDate() - 7); return date.toISOString().slice(0, 10) }; if (filter === 'This Month') return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-01`; return '' }
export const paymentMatchesDate = (payment: Payment, filter: string) => !dateRangeStart(filter) || payment.date >= dateRangeStart(filter)
export const paymentMethods = ['All Methods', ...methods] as const
export const dateFilters = ['Today', 'This Week', 'This Month', 'All Payments'] as const
export const getStudent = (id: string) => students.find((student) => student.id === id)
export const getPayment = (receipt: string, list: Payment[] = payments) => list.find((payment) => payment.receipt === receipt)
export const receiptDetails = (payment: Payment) => ({ ...payment, student: studentForPayment(payment) })
export const currentPeriod = { session: '2026/2027', term: 'First Term' }
export const recordedBy = 'Grace Adebayo'
export const schoolName = 'Northbridge Preparatory School'
export const schoolAddress = '12 Independence Avenue, Lagos'
export const paymentLabel = (payment: Payment) => `${payment.session} · ${payment.term}`
export const remainingBalance = (student: Student, amount: number) => studentBalanceAfter(student, amount)
export const outstandingLabel = (student: Student) => currentBalance(student) === 0 ? 'Paid in full' : `${naira(currentBalance(student))} outstanding`
export const currentStudentFees = (student: Student) => ({ total: student.fees, paid: student.paid, outstanding: currentBalance(student), previous: student.previousOutstanding })
export const paymentDateLabel = (payment: Payment) => formatDate(payment.date)
export const paymentSummary = (payment: Payment) => ({ student: paymentStudentName(payment), amount: naira(payment.amount), method: payment.method, date: paymentDateLabel(payment) })
export const emptyPayments: Payment[] = []
export const pageSize = 10
export const maxPaymentAmount = (student: Student) => currentBalance(student)
export const paymentPeriod = (session: string, term: string) => `${session} · ${term}`
export const searchStudents = (query: string) => students.filter((student) => studentSearchText(student).includes(query.toLowerCase()))
export const searchPayments = (query: string, method: string, date: string, list: Payment[] = payments) => list.filter((payment) => paymentSearchText(payment).includes(query.toLowerCase()) && (method === 'All Methods' || payment.method === method) && paymentMatchesDate(payment, date))
export const addPaymentToStudent = (student: Student, amount: number): Student => ({ ...student, paid: student.paid + amount })
export const paymentRecord = (studentId: string, amount: number, method: Payment['method'], date: string, session: string, term: string, reference?: string, notes?: string): Payment => ({ receipt: makeReceipt(), studentId, amount, method, date, session, term, reference, notes })
export const paymentValidityMessage = (amount: number, student: Student) => amount <= 0 ? 'Enter an amount greater than zero.' : amount > currentBalance(student) ? `Enter an amount no greater than ${naira(currentBalance(student))}.` : ''
export const paymentRoute = '/payments'
export const newPaymentRoute = '/payments/new'
export const receiptRoute = (receipt: string) => `/payments/receipt/${receipt}`
export const currentDateInput = today
export const studentOptions = students.map((student) => ({ value: student.id, label: `${student.name} · ${student.admission}` }))
export const noOp = () => undefined
export const paymentCount = (list: Payment[] = payments) => list.length
export const totalPayments = (list: Payment[] = payments) => list.reduce((sum, payment) => sum + payment.amount, 0)
export const totalOutstanding = () => students.reduce((sum, student) => sum + currentBalance(student), 0)
export const lastPayment = (list: Payment[] = payments) => list[0]
export const previousOutstanding = (student: Student) => student.previousOutstanding
export const hasPreviousOutstanding = (student: Student) => student.previousOutstanding > 0
export const paymentMethodLabel = (method: Payment['method']) => method
export const studentName = (id: string) => getStudent(id)?.name ?? ''
export const sessionLabel = (session: string) => session
export const termLabel = (term: string) => term
export const currencyPrefix = '₦'
export const defaultPaymentMethod: Payment['method'] = 'Bank Transfer'
export const defaultPaymentDate = today()
export const paymentReceiptTitle = (payment: Payment) => `Receipt ${payment.receipt}`
export const paymentReceiptFilename = (payment: Payment) => `${payment.receipt}.pdf`
export const supportedPaymentMethods = methods
export const supportedTerms = terms
export const supportedSessions = sessions
export const findStudent = getStudent
export const findPayment = getPayment
export const paymentAmount = (payment: Payment) => payment.amount
export const paymentReference = (payment: Payment) => payment.reference ?? 'Not provided'
export const paymentNotes = (payment: Payment) => payment.notes ?? '—'
export const paymentAcademicPeriod = (payment: Payment) => paymentPeriod(payment.session, payment.term)
export const isCurrentPeriod = (payment: Payment) => payment.session === currentPeriod.session && payment.term === currentPeriod.term
export const currentTerm = currentPeriod.term
export const currentSession = currentPeriod.session
