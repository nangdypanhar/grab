import {
  ArrowLeft, ArrowRight, Banknote, Bell, BookOpen, Car, Check, ChevronRight, CircleAlert, CircleCheck, CircleMinus, CircleUserRound, Download, Eye,
  FilePen, FilePlus, FileText, Files, Gift, Hourglass, Image, Inbox, LayoutDashboard, LifeBuoy, Lock, LogOut, Mail, Menu, MessageCircleQuestionMark,
  Mic, Package, Paperclip, PencilLine, Plus, Printer, RefreshCw, Reply, Search, Send, Share2, Smartphone, Store, Ticket, TicketPercent, TriangleAlert,
  Upload, UserPlus, UserRound, Users, Utensils, X,
} from 'lucide-react';

/* Lucide icons, ISC License. Names follow the approved prototype */
const ICONS = {
  'arrow-left': ArrowLeft, 'arrow-right': ArrowRight, banknote: Banknote, bell: Bell, 'book-open': BookOpen, car: Car, check: Check,
  'chevron-right': ChevronRight, 'circle-alert': CircleAlert, 'circle-check': CircleCheck, 'circle-minus': CircleMinus,
  'circle-user-round': CircleUserRound, download: Download, eye: Eye, 'file-pen': FilePen, 'file-plus': FilePlus, 'file-text': FileText, files: Files,
  gift: Gift, hourglass: Hourglass, image: Image, inbox: Inbox, 'layout-dashboard': LayoutDashboard, 'life-buoy': LifeBuoy, lock: Lock,
  'log-out': LogOut, mail: Mail, menu: Menu, 'message-circle-question-mark': MessageCircleQuestionMark, mic: Mic, package: Package,
  paperclip: Paperclip, 'pencil-line': PencilLine, plus: Plus, printer: Printer, 'refresh-cw': RefreshCw, reply: Reply, search: Search, send: Send,
  'share-2': Share2, smartphone: Smartphone, store: Store, ticket: Ticket, 'ticket-percent': TicketPercent, 'triangle-alert': TriangleAlert,
  upload: Upload, 'user-plus': UserPlus, 'user-round': UserRound, users: Users, utensils: Utensils, x: X,
};

export function Icon({ name }) {
  const Shape = ICONS[name];
  return <Shape className="icon" aria-hidden="true" />;
}
