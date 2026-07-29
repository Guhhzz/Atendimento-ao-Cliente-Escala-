(() => {
      'use strict';

      const STORAGE_KEY = 'gazinEscalasApp_v1';
      const SESSION_KEY = 'gazinEscalasSession_v2';
      const VIEWER_KEY = 'gazinEscalasViewerEmployee_v1';
      const VIEWER_SCOPE_KEY = 'gazinEscalasViewerScope_v1';
      const THEME_KEY = 'gazinEscalasTheme_v1';
      const WEEKDAY_NAMES = ['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'];
      const WEEKDAY_SHORT = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
      const ACTIVE_STATUSES = new Set(['work','home','oncall','training']);
      const DEFAULT_WORK_REGIME = '5x2';
      const DEFAULT_WEEKLY_TARGET = '40:00';
      const DEFAULT_WEEKLY_WORK_DAYS = 5;
      const DEFAULT_SHIFT = '08:00 - 17:00';
      const DEFAULT_BREAK_MINUTES = 60;
      const DEFAULT_LOGO_SRC = 'assets/logo-atendimento-cliente.svg';
      const DEFAULT_LOGO_MARK_SRC = 'assets/logo-atendimento-icon.svg';
      const OFFICIAL_DATA_VERSION = window.GAZIN_OFFICIAL_DATA?.version || null;
      const OFFICIAL_SAMPLE_SCHEDULE_VERSION = 1;
      const HIDDEN_TEAM_IDS = new Set(['coordenadora-geral','gerente-do-atendimento-ao-cliente']);
      const SHIFT_PRESETS = [
        '08:00 - 17:00',
        '08:00 - 17:20',
        '08:00 - 18:00',
        '08:00 - 19:00',
        '08:30 - 17:30',
        '09:00 - 18:00',
        '09:00 - 19:00',
        '10:00 - 19:00',
        '11:00 - 19:00',
        '12:00 - 19:00',
        '13:00 - 19:00'
      ];
      const STATUS = {
        work: { label: 'Trabalho', short: 'TR', className: 'st-work' },
        home: { label: 'Home office', short: 'HO', className: 'st-home' },
        oncall: { label: 'Plantão', short: 'PL', className: 'st-oncall' },
        training: { label: 'Treinamento', short: 'TN', className: 'st-training' },
        off: { label: 'Folga', short: 'FO', className: 'st-off' },
        vacation: { label: 'Férias', short: 'FE', className: 'st-vacation' },
        bank: { label: 'Banco de horas', short: 'BH', className: 'st-bank' }
      };

      let state = loadState();
      let session = loadSession();
      let viewDate = startOfMonth(new Date());
      let selectedDayISO = null;
      let editingAssignment = null;
      let employeePhotoDraft = null;
      let activeShiftInput = null;
      let activeCalendarPreviewCell = null;
      let calendarPreviewCloseTimer = null;

      const $ = (id) => document.getElementById(id);
      const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
      const icon = (name, cls = '') => `<svg class="icon ${cls}"><use href="#i-${name}"/></svg>`;
      const esc = (value) => String(value ?? '').replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
      const normalize = (value) => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();

      function createDemoState() {
        const official = createOfficialState();
        if (official) return official;

        const teams = [
          { id: 'assistencia', name: 'Gazin Assistência', coordinator: 'Mariana Costa' },
          { id: 'gazin-com', name: 'Gazin.com', coordinator: 'Carlos Eduardo' },
          { id: 'gazin-bank', name: 'GazinBank', coordinator: 'Fernanda Lopes' }
        ];
        const employees = [
          { id:'emp-ana', teamId:'assistencia', name:'Ana Paula Martins', code:'10427', role:'Agente de Atendimento', email:'ana.martins@gazin.com.br', phone:'Ramal 312', defaultShift:'08:00 - 17:20', photo:null, color:'#0b6be7' },
          { id:'emp-joao', teamId:'assistencia', name:'João Victor Santos', code:'10816', role:'Agente de Atendimento', email:'joao.santos@gazin.com.br', phone:'Ramal 318', defaultShift:'09:00 - 18:20', photo:null, color:'#7754d8' },
          { id:'emp-camila', teamId:'assistencia', name:'Camila Rodrigues', code:'10954', role:'Agente de Atendimento', email:'camila.rodrigues@gazin.com.br', phone:'Ramal 327', defaultShift:'10:00 - 19:20', photo:null, color:'#087f9b' },
          { id:'emp-lucas', teamId:'assistencia', name:'Lucas Almeida', code:'11102', role:'Agente de Atendimento', email:'lucas.almeida@gazin.com.br', phone:'Ramal 329', defaultShift:'08:00 - 17:20', photo:null, color:'#d47b05' },
          { id:'emp-beatriz', teamId:'gazin-com', name:'Beatriz Souza', code:'10718', role:'Agente de E-commerce', email:'beatriz.souza@gazin.com.br', phone:'Ramal 401', defaultShift:'08:00 - 17:20', photo:null, color:'#cf2d3a' },
          { id:'emp-rafael', teamId:'gazin-com', name:'Rafael Lima', code:'11230', role:'Agente de E-commerce', email:'rafael.lima@gazin.com.br', phone:'Ramal 405', defaultShift:'09:00 - 18:20', photo:null, color:'#168b5a' },
          { id:'emp-bruna', teamId:'gazin-com', name:'Bruna Ferreira', code:'11347', role:'Agente de E-commerce', email:'bruna.ferreira@gazin.com.br', phone:'Ramal 409', defaultShift:'10:00 - 19:20', photo:null, color:'#0758bd' },
          { id:'emp-pedro', teamId:'gazin-bank', name:'Pedro Henrique Alves', code:'10631', role:'Agente GazinBank', email:'pedro.alves@gazin.com.br', phone:'Ramal 521', defaultShift:'08:00 - 17:20', photo:null, color:'#9a5a15' },
          { id:'emp-juliana', teamId:'gazin-bank', name:'Juliana Ribeiro', code:'11027', role:'Agente GazinBank', email:'juliana.ribeiro@gazin.com.br', phone:'Ramal 526', defaultShift:'09:00 - 18:20', photo:null, color:'#b7438e' },
          { id:'emp-thiago', teamId:'gazin-bank', name:'Thiago Oliveira', code:'11402', role:'Agente GazinBank', email:'thiago.oliveira@gazin.com.br', phone:'Ramal 529', defaultShift:'10:00 - 19:20', photo:null, color:'#49647f' }
        ];
        const users = [
          { id:'usr-admin', name:'Administrador Gazin', username:'admin', password:'1234', role:'admin', teamId:null, active:true },
          { id:'usr-coord-assistencia', name:'Mariana Costa', username:'mariana.costa', password:'1234', role:'coordinator', teamId:'assistencia', active:true },
          { id:'usr-coord-gazin-com', name:'Carlos Eduardo', username:'carlos.eduardo', password:'1234', role:'coordinator', teamId:'gazin-com', active:true },
          { id:'usr-coord-gazin-bank', name:'Fernanda Lopes', username:'fernanda.lopes', password:'1234', role:'coordinator', teamId:'gazin-bank', active:true }
        ];
        const demo = {
          version: 4,
          settings: defaultSettings(),
          teams,
          users,
          employees,
          schedules: {}
        };
        const current = startOfMonth(new Date());
        seedMonth(demo, current);
        seedMonth(demo, addMonths(current, 1));
        return demo;
      }

      function createOfficialState() {
        const official = window.GAZIN_OFFICIAL_DATA;
        if (!official || !Array.isArray(official.teams) || !Array.isArray(official.employees)) return null;
        const teams = official.teams.filter(team => !HIDDEN_TEAM_IDS.has(team.id));
        const employees = official.employees.filter(employee => !HIDDEN_TEAM_IDS.has(employee.teamId));
        const data = {
          version: 7,
          officialDataVersion: official.version || OFFICIAL_DATA_VERSION,
          settings: defaultSettings(),
          teams: teams.map(team => ({
            id: team.id,
            name: team.name,
            coordinator: team.coordinator || 'Não definido'
          })),
          users: defaultAdminUsers(),
          employees: employees.map(employee => ({
            id: employee.id,
            teamId: employee.teamId,
            name: employee.name,
            code: employee.code || '',
            role: employee.role || 'Colaborador(a)',
            email: employee.email || '',
            phone: employee.phone || '',
            defaultShift: employee.defaultShift || '',
            photo: employee.photo || null,
            color: employee.color || randomColor(employee.name),
            active: employee.active !== false,
            sourceRow: employee.sourceRow || null,
            sourceBlock: employee.sourceBlock || ''
          })),
          schedules: {}
        };
        return ensureOfficialSampleSchedules(data);
      }

      function defaultAdminUsers() {
        return [{ id:'usr-admin', name:'Administrador Gazin', username:'admin', password:'1234', role:'admin', teamId:null, active:true }];
      }

      function defaultSettings() {
        return {
          systemName:'Gazin Escalas',
          department:'Atendimento ao Cliente',
          workRegime:DEFAULT_WORK_REGIME,
          defaultShift:DEFAULT_SHIFT,
          weeklyTarget:DEFAULT_WEEKLY_TARGET,
          weeklyWorkDays:DEFAULT_WEEKLY_WORK_DAYS,
          breakMinutes:DEFAULT_BREAK_MINUTES,
          logo:null
        };
      }

      function applyOfficialRoster(data) {
        const officialState = createOfficialState();
        if (!officialState || data.officialDataVersion === officialState.officialDataVersion) return data;

        data.settings = { ...officialState.settings, ...(data.settings || {}) };
        data.teams = officialState.teams;
        data.employees = officialState.employees;
        data.users = (Array.isArray(data.users) ? data.users.filter(user => user.role === 'admin') : []);
        if (!data.users.length) data.users = defaultAdminUsers();
        data.schedules = cleanSchedulesForEmployees(data.schedules || {}, new Set(data.employees.map(employee => employee.id)));
        data.officialDataVersion = officialState.officialDataVersion;
        data.version = 7;
        return data;
      }

      function cleanSchedulesForEmployees(schedules, validEmployeeIds) {
        const cleaned = {};
        Object.entries(schedules || {}).forEach(([dateISO, day]) => {
          Object.entries(day || {}).forEach(([employeeId, item]) => {
            if (!validEmployeeIds.has(employeeId)) return;
            cleaned[dateISO] ||= {};
            cleaned[dateISO][employeeId] = item;
          });
        });
        return cleaned;
      }

      function seedMonth(target, monthDate) {
        const year = monthDate.getFullYear();
        const month = monthDate.getMonth();
        const days = daysInMonth(monthDate);
        const byTeam = Object.fromEntries(target.teams.map(t => [t.id, target.employees.filter(e => e.teamId === t.id)]));
        for (let d = 1; d <= days; d++) {
          const date = new Date(year, month, d);
          const dow = date.getDay();
          const key = toISO(date);
          target.schedules[key] ||= {};
          target.teams.forEach((team, teamIndex) => {
            byTeam[team.id].forEach((employee, employeeIndex) => {
              let status = 'work';
              let shift = employee.defaultShift;
              let note = '';
              if (dow === 0) status = ((d + employeeIndex + teamIndex) % 7 === 0) ? 'oncall' : 'off';
              if (dow === 6) status = ((d + employeeIndex + teamIndex) % 3 === 0) ? 'oncall' : 'off';
              if (dow === 3 && employeeIndex === 0) status = 'home';
              if (d === 10 + teamIndex && employeeIndex === 1 && dow !== 0) { status = 'training'; note = 'Treinamento interno das 14h às 16h.'; }
              if (team.id === 'gazin-com' && employee.id === 'emp-rafael' && d >= 15 && d <= 19) { status = 'vacation'; shift = ''; note = 'Período de férias programado.'; }
              if (team.id === 'gazin-bank' && employee.id === 'emp-juliana' && d === 8) { status = 'off'; shift = ''; note = 'Folga programada.'; }
              if (team.id === 'assistencia' && employee.id === 'emp-camila' && d === 24) { note = 'Apoio ao treinamento de novos colaboradores.'; }
              if (status === 'off' || status === 'vacation' || status === 'bank') shift = '';
              target.schedules[key][employee.id] = { status, shift, note };
            });
          });
        }
      }

      function ensureOfficialSampleSchedules(data) {
        if (!OFFICIAL_DATA_VERSION || data.sampleScheduleVersion === OFFICIAL_SAMPLE_SCHEDULE_VERSION) return data;
        seedOfficialSampleMonth(data, new Date(2026, 6, 1));
        data.sampleScheduleVersion = OFFICIAL_SAMPLE_SCHEDULE_VERSION;
        return data;
      }

      function seedOfficialSampleMonth(target, monthDate) {
        const shiftRotation = [
          '08:00 - 17:00',
          '08:30 - 17:30',
          '09:00 - 18:00',
          '10:00 - 19:00'
        ];
        const year = monthDate.getFullYear();
        const month = monthDate.getMonth();
        const days = daysInMonth(monthDate);
        const byTeam = Object.fromEntries(target.teams.map(team => [
          team.id,
          target.employees
            .filter(employee => employee.teamId === team.id && employee.active !== false)
            .sort((a,b) => a.name.localeCompare(b.name,'pt-BR'))
        ]));

        target.settings ||= defaultSettings();
        target.settings.workRegime = '5x2';
        target.settings.weeklyTarget = '40:00';
        target.settings.weeklyWorkDays = 5;
        target.settings.defaultShift ||= DEFAULT_SHIFT;
        target.settings.breakMinutes = Number(target.settings.breakMinutes ?? DEFAULT_BREAK_MINUTES);

        Object.entries(byTeam).forEach(([teamId, employees], teamIndex) => {
          employees.forEach((employee, employeeIndex) => {
            const defaultShift = shiftRotation[(employeeIndex + teamIndex) % shiftRotation.length];
            if (!employee.defaultShift) employee.defaultShift = defaultShift;
          });
        });

        for (let d = 1; d <= days; d++) {
          const date = new Date(year, month, d);
          const dow = date.getDay();
          const key = toISO(date);
          target.schedules[key] ||= {};
          target.teams.forEach((team, teamIndex) => {
            (byTeam[team.id] || []).forEach((employee, employeeIndex) => {
              if (target.schedules[key][employee.id]) return;
              const baseShift = employee.defaultShift || shiftRotation[(employeeIndex + teamIndex) % shiftRotation.length];
              const isWeekend = dow === 0 || dow === 6;
              let status = isWeekend ? 'off' : 'work';
              let shift = isWeekend ? '' : baseShift;
              let note = '';

              if (!isWeekend && dow === 2 && (employeeIndex + teamIndex) % 6 === 0) status = 'home';
              if (!isWeekend && d === 16 && employeeIndex === teamIndex % Math.max(1, byTeam[team.id].length)) {
                status = 'training';
                note = 'Treinamento de alinhamento operacional.';
              }

              target.schedules[key][employee.id] = { status, shift, note };
            });
          });
        }
      }

      function loadState() {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (!raw) return createDemoState();
          const parsed = JSON.parse(raw);
          if (!validateState(parsed)) throw new Error('Estrutura inválida');
          return migrateState(parsed);
        } catch (error) {
          console.warn('Falha ao carregar dados locais:', error);
          return createDemoState();
        }
      }

      function validateState(data) {
        return data && typeof data === 'object' && Array.isArray(data.teams) && Array.isArray(data.employees) && data.schedules && data.settings;
      }

      function migrateState(data) {
        Object.values(data.schedules || {}).forEach(day => {
          Object.values(day || {}).forEach(item => {
            if (!item || typeof item !== 'object') return;
            if (item.status === 'leave') {
              item.status = 'off';
              item.shift = '';
            }
          });
        });
        data.teams = Array.isArray(data.teams) ? data.teams : [];
        data.teams.forEach(team => {
          if (!team.coordinator) team.coordinator = team.coordinator || 'Coordenador';
        });
        if (!Array.isArray(data.users) || !data.users.length) data.users = defaultAccessUsers(data.teams);
        data.settings ||= {};
        const hadRegime = !!data.settings.workRegime;
        data.settings.workRegime ||= DEFAULT_WORK_REGIME;
        if (!hadRegime && (!data.settings.weeklyTarget || data.settings.weeklyTarget === '44:00')) data.settings.weeklyTarget = DEFAULT_WEEKLY_TARGET;
        data.settings.weeklyTarget ||= DEFAULT_WEEKLY_TARGET;
        data.settings.weeklyWorkDays = Number(data.settings.weeklyWorkDays) || (data.settings.workRegime === '6x1' ? 6 : DEFAULT_WEEKLY_WORK_DAYS);
        data.settings.breakMinutes = Number(data.settings.breakMinutes ?? DEFAULT_BREAK_MINUTES);
        data.settings.defaultShift ||= DEFAULT_SHIFT;
        delete data.settings.supervisorPassword;
        delete data.settings.coordinatorPassword;
        data = applyOfficialRoster(data);
        data = removeHiddenRosterItems(data);
        data = ensureOfficialSampleSchedules(data);
        data.version = OFFICIAL_DATA_VERSION ? 7 : 4;
        return data;
      }

      function removeHiddenRosterItems(data) {
        data.teams = (data.teams || []).filter(team => !HIDDEN_TEAM_IDS.has(team.id));
        data.employees = (data.employees || []).filter(employee => !HIDDEN_TEAM_IDS.has(employee.teamId));
        const validTeamIds = new Set(data.teams.map(team => team.id));
        const validEmployeeIds = new Set(data.employees.map(employee => employee.id));
        data.users = (data.users || []).filter(user => user.role === 'admin' || validTeamIds.has(user.teamId));
        data.schedules = cleanSchedulesForEmployees(data.schedules || {}, validEmployeeIds);
        if (!validTeamIds.has(data.settings?.lastTeamId)) delete data.settings.lastTeamId;
        return data;
      }

      function defaultAccessUsers(teams) {
        const defaults = defaultAdminUsers();
        const knownUsernames = { 'assistencia':'mariana.costa', 'gazin-com':'carlos.eduardo', 'gazin-bank':'fernanda.lopes' };
        teams.forEach((team,index) => defaults.push({
          id:`usr-coord-${team.id}`,
          name:team.coordinator || `Coordenador ${team.name}`,
          username:knownUsernames[team.id] || `coordenador.${index+1}`,
          password:'1234',
          role:'coordinator',
          teamId:team.id,
          active:true
        }));
        return defaults;
      }

      function saveState() {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
          updateStorageMeter();
        } catch (error) {
          toast('Não foi possível salvar', 'O navegador pode ter atingido o limite de armazenamento. Tente usar fotos menores ou exportar um backup.', 'error');
          console.error(error);
        }
      }

      function loadSession() {
        try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; }
      }
      function saveSession() { try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch (error) { console.warn('Sessão não pôde ser persistida:', error); } }
      function clearSession() { try { sessionStorage.removeItem(SESSION_KEY); } catch (error) { console.warn('Sessão não pôde ser removida:', error); } session = null; }

      function startOfMonth(date) { return new Date(date.getFullYear(), date.getMonth(), 1); }
      function addMonths(date, amount) { return new Date(date.getFullYear(), date.getMonth() + amount, 1); }
      function daysInMonth(date) { return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate(); }
      function toISO(date) {
        const y = date.getFullYear();
        const m = String(date.getMonth()+1).padStart(2,'0');
        const d = String(date.getDate()).padStart(2,'0');
        return `${y}-${m}-${d}`;
      }
      function fromISO(iso) {
        const [y,m,d] = String(iso).split('-').map(Number);
        return new Date(y, (m || 1)-1, d || 1);
      }
      function formatMonth(date) { return new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric'}).format(date); }
      function formatDateLong(date) { return new Intl.DateTimeFormat('pt-BR',{weekday:'long',day:'2-digit',month:'long',year:'numeric'}).format(date); }
      function capitalize(text) { return text ? text.charAt(0).toUpperCase() + text.slice(1) : ''; }
      function sameDay(a,b) { return a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate(); }
      function formatShortDate(date) {
        return new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'2-digit'}).format(date);
      }
      function parseTimeToMinutes(hours, minutes = '0') {
        return Number(hours) * 60 + Number(minutes || 0);
      }
      function parseDurationMinutes(value) {
        const text = String(value || '').trim().toLowerCase();
        if (!text) return 0;
        const range = text.match(/(\d{1,2}):(\d{2})\s*(?:-|–|—|a|às)\s*(\d{1,2}):(\d{2})/i);
        if (range) {
          const start = parseTimeToMinutes(range[1], range[2]);
          let end = parseTimeToMinutes(range[3], range[4]);
          if (end < start) end += 24 * 60;
          return Math.max(0, end - start);
        }
        const hourText = text.match(/(\d{1,2})\s*h(?:\s*(\d{1,2}))?/i);
        if (hourText) return parseTimeToMinutes(hourText[1], hourText[2] || '0');
        const clockText = text.match(/^(\d{1,2}):(\d{2})$/);
        if (clockText) return parseTimeToMinutes(clockText[1], clockText[2]);
        return 0;
      }
      function isTimeRange(value) {
        return /(\d{1,2}):(\d{2})\s*(?:-|–|—|a|às)\s*(\d{1,2}):(\d{2})/i.test(String(value || ''));
      }
      function breakMinutes() {
        const value = Number(state.settings?.breakMinutes);
        return Number.isFinite(value) ? Math.max(0, Math.min(240, value)) : DEFAULT_BREAK_MINUTES;
      }
      function plannedShiftMinutes(value) {
        const raw = parseDurationMinutes(value);
        if (raw > 6 * 60 && isTimeRange(value)) return Math.max(0, raw - breakMinutes());
        return raw;
      }
      function formatMinutes(minutes) {
        const safe = Math.max(0, Math.round(minutes || 0));
        const hours = Math.floor(safe / 60);
        const mins = safe % 60;
        return `${hours}h${String(mins).padStart(2,'0')}`;
      }
      function formatDifference(minutes) {
        if (minutes === 0) return 'Meta batida';
        const prefix = minutes > 0 ? '+' : '-';
        return `${prefix}${formatMinutes(Math.abs(minutes))}`;
      }
      function weeklyTargetMinutes() {
        return parseDurationMinutes(state.settings?.weeklyTarget || DEFAULT_WEEKLY_TARGET) || parseDurationMinutes(DEFAULT_WEEKLY_TARGET);
      }
      function weeklyWorkDaysTarget() {
        const value = Number(state.settings?.weeklyWorkDays);
        return Number.isFinite(value) && value > 0 ? Math.min(7, Math.round(value)) : DEFAULT_WEEKLY_WORK_DAYS;
      }
      function workRegimeLabel() {
        const regime = state.settings?.workRegime || DEFAULT_WORK_REGIME;
        if (regime === '5x2') return '5x2';
        if (regime === '6x1') return '6x1';
        return 'Personalizado';
      }
      function monthWeeks(monthDate) {
        const weeks = [];
        const lastDay = daysInMonth(monthDate);
        let cursor = 1;
        while (cursor <= lastDay) {
          const start = new Date(monthDate.getFullYear(), monthDate.getMonth(), cursor);
          const end = new Date(start);
          end.setDate(start.getDate() + ((7 - start.getDay()) % 7));
          if (end.getMonth() !== monthDate.getMonth()) end.setTime(new Date(monthDate.getFullYear(), monthDate.getMonth(), lastDay).getTime());
          weeks.push({ start, end });
          cursor = end.getDate() + 1;
        }
        return weeks;
      }
      function weeklyEmployeeMinutes(employee, week) {
        let total = 0;
        for (let date = new Date(week.start); date <= week.end; date.setDate(date.getDate()+1)) {
          const item = assignment(toISO(date), employee.id);
          if (!item || !ACTIVE_STATUSES.has(item.status)) continue;
          total += plannedShiftMinutes(item.shift || employee.defaultShift || state.settings.defaultShift);
        }
        return total;
      }
      function weeklyEmployeeActiveDays(employee, week) {
        let total = 0;
        for (let date = new Date(week.start); date <= week.end; date.setDate(date.getDate()+1)) {
          const item = assignment(toISO(date), employee.id);
          if (item && ACTIVE_STATUSES.has(item.status)) total++;
        }
        return total;
      }
      function getTeam(id) { return state.teams.find(t => t.id === id); }
      function getEmployee(id) { return state.employees.find(e => e.id === id); }
      function getUser(id) { return state.users?.find(user => user.id === id); }
      function currentUser() { return getUser(session?.userId); }
      function isViewer() { return session?.role === 'viewer'; }
      function isAdmin() { return session?.role === 'admin'; }
      function isCoordinator() { return session?.role === 'coordinator'; }
      function canEdit() { return isAdmin() || isCoordinator(); }
      function viewerScope() { return session?.viewScope === 'mine' ? 'mine' : 'team'; }
      function isViewerTeamMode() { return isViewer() && viewerScope() === 'team'; }
      function isViewerPersonalMode() { return isViewer() && viewerScope() === 'mine'; }
      function canAccessEmployee(employee) {
        if (!employee) return false;
        if (isViewer()) {
          const sameTeam = employee.teamId === session?.teamId;
          return sameTeam && (isViewerTeamMode() || employee.id === session?.employeeId);
        }
        if (canEdit()) return employee.teamId === session?.teamId;
        return false;
      }
      function currentTeamEmployees() {
        if (!session) return [];
        const teamEmployees = state.employees.filter(e => e.teamId === session.teamId).sort((a,b) => a.name.localeCompare(b.name,'pt-BR'));
        if (isViewerPersonalMode()) {
          const employee = getEmployee(session.employeeId);
          return employee && employee.teamId === session.teamId ? [employee] : [];
        }
        return teamEmployees;
      }
      function teamAllEmployees() { return state.employees.filter(e => e.teamId === session?.teamId).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR')); }
      function assignment(dateISO, employeeId) { return state.schedules?.[dateISO]?.[employeeId] || null; }
      function coordinatorName(teamId) { return getTeam(teamId)?.coordinator || 'Coordenador'; }
      function avatarData(name, color = '#0b6be7') {
        const initials = String(name || 'U').trim().split(/\s+/).slice(0,2).map(p => p[0] || '').join('').toUpperCase();
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop stop-color="${color}"/><stop offset="1" stop-color="#05275f"/></linearGradient></defs><rect width="96" height="96" rx="48" fill="url(#g)"/><circle cx="76" cy="20" r="13" fill="#e5252a" opacity=".92"/><text x="48" y="58" text-anchor="middle" font-family="Arial,sans-serif" font-size="32" font-weight="700" fill="white">${initials}</text></svg>`;
        return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
      }
      function employeePhoto(emp) { return emp?.photo && /^data:image\//.test(emp.photo) ? emp.photo : avatarData(emp?.name, emp?.color); }
      function sessionAvatar() {
        if (isViewer()) return employeePhoto(getEmployee(session.employeeId));
        return avatarData(currentUser()?.name || (isAdmin() ? 'Administrador' : coordinatorName(session?.teamId)), '#2b82f0');
      }

      function rememberedTheme() {
        try { return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'; }
        catch { return 'light'; }
      }

      function applyTheme(theme) {
        const nextTheme = theme === 'dark' ? 'dark' : 'light';
        document.body.dataset.theme = nextTheme;
        const toggle = $('themeToggle');
        const label = $('themeToggleLabel');
        if (!toggle || !label) return;
        const dark = nextTheme === 'dark';
        toggle.setAttribute('aria-pressed', String(dark));
        toggle.setAttribute('aria-label', dark ? 'Alternar para modo claro' : 'Alternar para modo escuro');
        label.textContent = dark ? 'Claro' : 'Escuro';
      }

      function toggleTheme() {
        const nextTheme = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
        applyTheme(nextTheme);
        try { localStorage.setItem(THEME_KEY, nextTheme); }
        catch (error) { console.warn('Preferência de tema não pôde ser salva:', error); }
      }

      function enhanceSelects(root = document) {
        $$('select', root).forEach(select => {
          if (select.dataset.smartSelect === 'true') {
            syncSmartSelect(select);
            return;
          }

          const wrapper = document.createElement('div');
          wrapper.className = 'smart-select';
          select.parentNode.insertBefore(wrapper, select);
          wrapper.appendChild(select);
          select.classList.add('native-select');
          select.dataset.smartSelect = 'true';

          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'smart-select-btn';
          button.setAttribute('aria-haspopup', 'listbox');
          button.innerHTML = '<span class="smart-select-value"></span><span class="smart-select-caret" aria-hidden="true"></span>';

          const menu = document.createElement('div');
          menu.className = 'smart-select-menu';
          menu.setAttribute('role', 'listbox');

          wrapper.appendChild(button);
          wrapper.appendChild(menu);

          button.addEventListener('click', event => {
            event.preventDefault();
            event.stopPropagation();
            if (select.disabled) return;
            toggleSmartSelect(select);
          });
          button.addEventListener('keydown', event => handleSmartSelectButtonKeydown(event, select));
          select.addEventListener('change', () => syncSmartSelect(select));
          syncSmartSelect(select);
        });
      }

      function syncSmartSelect(select) {
        const wrapper = select.closest('.smart-select');
        if (!wrapper) return;
        const button = wrapper.querySelector('.smart-select-btn');
        const value = wrapper.querySelector('.smart-select-value');
        const menu = wrapper.querySelector('.smart-select-menu');
        const selected = select.options[select.selectedIndex];

        value.textContent = selected?.textContent || 'Selecione';
        button.disabled = select.disabled;
        button.setAttribute('aria-expanded', wrapper.classList.contains('open') ? 'true' : 'false');
        menu.innerHTML = Array.from(select.options).map(option => {
          const selectedClass = option.selected ? ' selected' : '';
          const disabledAttr = option.disabled ? ' disabled' : '';
          return `<button class="smart-select-option${selectedClass}" type="button" role="option" data-value="${esc(option.value)}" aria-selected="${option.selected ? 'true' : 'false'}"${disabledAttr}>${esc(option.textContent)}</button>`;
        }).join('');

        $$('.smart-select-option', menu).forEach(optionButton => {
          optionButton.addEventListener('click', event => {
            event.preventDefault();
            event.stopPropagation();
            if (optionButton.disabled) return;
            select.value = optionButton.dataset.value;
            select.dispatchEvent(new Event('change', { bubbles: true }));
            closeSmartSelect(select);
          });
          optionButton.addEventListener('keydown', event => handleSmartSelectOptionKeydown(event, select));
        });
      }

      function toggleSmartSelect(select) {
        const wrapper = select.closest('.smart-select');
        if (!wrapper) return;
        const shouldOpen = !wrapper.classList.contains('open');
        closeSmartSelects(select);
        if (shouldOpen) openSmartSelect(select);
      }

      function openSmartSelect(select) {
        const wrapper = select.closest('.smart-select');
        if (!wrapper) return;
        syncSmartSelect(select);
        wrapper.classList.add('open');
        wrapper.querySelector('.smart-select-btn')?.setAttribute('aria-expanded', 'true');
      }

      function closeSmartSelect(select) {
        const wrapper = select.closest('.smart-select');
        if (!wrapper) return;
        wrapper.classList.remove('open');
        wrapper.querySelector('.smart-select-btn')?.setAttribute('aria-expanded', 'false');
      }

      function closeSmartSelects(except = null) {
        $$('.smart-select.open').forEach(wrapper => {
          const select = wrapper.querySelector('select');
          if (select !== except) closeSmartSelect(select);
        });
      }

      function setupShiftSuggestions() {
        if ($('shiftSuggestions')) return;
        const popover = document.createElement('div');
        popover.id = 'shiftSuggestions';
        popover.className = 'shift-suggestion-popover';
        popover.hidden = true;
        document.body.appendChild(popover);

        popover.addEventListener('pointerdown', event => {
          const button = event.target.closest('[data-shift-value]');
          if (!button || !activeShiftInput) return;
          event.preventDefault();
          activeShiftInput.value = button.dataset.shiftValue;
          activeShiftInput.dispatchEvent(new Event('input', { bubbles: true }));
          activeShiftInput.dispatchEvent(new Event('change', { bubbles: true }));
          hideShiftSuggestions();
          activeShiftInput.focus();
        });

        document.addEventListener('focusin', event => {
          const input = event.target.closest('.shift-input');
          if (!input) return;
          showShiftSuggestions(input, true);
        });

        document.addEventListener('input', event => {
          if (event.target === activeShiftInput) showShiftSuggestions(activeShiftInput);
        });

        document.addEventListener('pointerdown', event => {
          if (!activeShiftInput) return;
          if (event.target.closest('#shiftSuggestions') || event.target.closest('.shift-input')) return;
          hideShiftSuggestions();
        });

        window.addEventListener('resize', hideShiftSuggestions);
        window.addEventListener('scroll', handleShiftSuggestionScroll, true);
      }

      function showShiftSuggestions(input, showAll = false) {
        if (!input || input.disabled || input.readOnly) return;
        const popover = $('shiftSuggestions');
        if (!popover) return;
        activeShiftInput = input;
        const term = showAll ? '' : normalize(input.value);
        const presets = SHIFT_PRESETS.filter(value => !term || normalize(value).includes(term));
        const items = (presets.length ? presets : SHIFT_PRESETS).map(value => `<button type="button" data-shift-value="${esc(value)}"><span>${esc(value)}</span></button>`).join('');
        popover.innerHTML = `<div class="shift-suggestion-title">Jornadas rápidas</div><div class="shift-suggestion-list">${items}</div>`;
        popover.hidden = false;
        positionShiftSuggestions(input, popover);
      }

      function positionShiftSuggestions(input, popover) {
        const rect = input.getBoundingClientRect();
        const width = Math.min(Math.max(rect.width, 248), window.innerWidth - 24);
        const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12));
        const below = rect.bottom + 7;
        const above = rect.top - Math.min(264, popover.offsetHeight || 264) - 7;
        const top = below + Math.min(264, popover.offsetHeight || 264) > window.innerHeight && above > 12 ? above : below;
        popover.style.width = `${width}px`;
        popover.style.left = `${left}px`;
        popover.style.top = `${Math.max(12, top)}px`;
      }

      function handleShiftSuggestionScroll(event) {
        const popover = $('shiftSuggestions');
        if (!popover || popover.hidden) return;
        const target = event.target;
        if (target === popover || target?.closest?.('#shiftSuggestions')) return;
        if (target === document || target === document.documentElement || target === document.body) {
          if (activeShiftInput) positionShiftSuggestions(activeShiftInput, popover);
          return;
        }
        hideShiftSuggestions();
      }

      function hideShiftSuggestions() {
        const popover = $('shiftSuggestions');
        if (popover) popover.hidden = true;
        activeShiftInput = null;
      }

      function handleSmartSelectButtonKeydown(event, select) {
        if (!['ArrowDown','Enter',' '].includes(event.key)) return;
        event.preventDefault();
        openSmartSelect(select);
        const menu = select.closest('.smart-select')?.querySelector('.smart-select-menu');
        const selectedOption = menu?.querySelector('.smart-select-option.selected:not(:disabled)') || menu?.querySelector('.smart-select-option:not(:disabled)');
        selectedOption?.focus();
      }

      function handleSmartSelectOptionKeydown(event, select) {
        const options = $$('.smart-select-option:not(:disabled)', select.closest('.smart-select'));
        const currentIndex = options.indexOf(event.currentTarget);
        if (event.key === 'Escape') {
          event.preventDefault();
          closeSmartSelect(select);
          select.closest('.smart-select')?.querySelector('.smart-select-btn')?.focus();
        }
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          options[Math.min(options.length - 1, currentIndex + 1)]?.focus();
        }
        if (event.key === 'ArrowUp') {
          event.preventDefault();
          options[Math.max(0, currentIndex - 1)]?.focus();
        }
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          event.currentTarget.click();
        }
      }

      function rememberedViewerEmployee() {
        try { return localStorage.getItem(VIEWER_KEY); } catch { return null; }
      }

      function rememberedViewerScope() {
        try { return localStorage.getItem(VIEWER_SCOPE_KEY) === 'mine' ? 'mine' : 'team'; } catch { return 'team'; }
      }

      function createViewerSession(preferredEmployeeId = null, preferredTeamId = null, preferredScope = null) {
        const remembered = rememberedViewerEmployee();
        let employee = getEmployee(preferredEmployeeId) || getEmployee(remembered);
        if (!employee && preferredTeamId) employee = state.employees.find(item => item.teamId === preferredTeamId);
        if (!employee) employee = state.employees[0] || null;
        const scope = preferredScope === 'mine' || preferredScope === 'team' ? preferredScope : rememberedViewerScope();
        return { role:'viewer', employeeId:employee?.id || null, teamId:employee?.teamId || preferredTeamId || state.teams[0]?.id || null, viewScope:scope };
      }

      function persistViewerSelection(employeeId) {
        try {
          if (employeeId) localStorage.setItem(VIEWER_KEY, employeeId);
          else localStorage.removeItem(VIEWER_KEY);
        } catch (error) { console.warn('Preferência de visualização não pôde ser salva:', error); }
      }

      function persistViewerScope(scope) {
        try { localStorage.setItem(VIEWER_SCOPE_KEY, scope === 'mine' ? 'mine' : 'team'); }
        catch (error) { console.warn('Filtro de visualização não pôde ser salvo:', error); }
      }

      function syncViewerScopeButtons() {
        const scope = isViewer() ? viewerScope() : rememberedViewerScope();
        $$('[data-viewer-scope]').forEach(button => {
          const active = button.dataset.viewerScope === scope;
          button.classList.toggle('active', active);
          button.setAttribute('aria-pressed', String(active));
        });
      }

      function populateSelectors() {
        const teamOptions = state.teams.map(team => `<option value="${esc(team.id)}">${esc(team.name)}</option>`).join('');
        $('viewerTeamSelect').innerHTML = teamOptions;
        $('adminTeamSelect').innerHTML = teamOptions;

        const viewerEmployee = isViewer() ? getEmployee(session.employeeId) : getEmployee(rememberedViewerEmployee());
        const viewerTeamId = viewerEmployee?.teamId || (isViewer() ? session.teamId : null) || state.teams[0]?.id || '';
        $('viewerTeamSelect').value = viewerTeamId;
        populateViewerEmployees(viewerTeamId, viewerEmployee?.id);
        syncViewerScopeButtons();

        if (isAdmin() && getTeam(session.teamId)) $('adminTeamSelect').value = session.teamId;
        enhanceSelects();
      }

      function populateViewerEmployees(teamId, preferredEmployeeId = null) {
        const employees = state.employees.filter(employee => employee.teamId === teamId).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
        $('viewerEmployeeSelect').innerHTML = employees.length
          ? employees.map(employee => `<option value="${esc(employee.id)}">${esc(employee.name)}${employee.code ? ` · ${esc(employee.code)}` : ''}</option>`).join('')
          : '<option value="">Nenhum colaborador cadastrado</option>';
        const selected = employees.some(employee => employee.id === preferredEmployeeId) ? preferredEmployeeId : employees[0]?.id || '';
        $('viewerEmployeeSelect').value = selected;
        return selected;
      }

      function initialize() {
        applyTheme(rememberedTheme());
        bindEvents();
        buildStatusOptions();
        buildBulkWeekdays();
        setupShiftSuggestions();
        setupCalendarPreview();
        if (!session || !isSessionValid(session) || isViewer()) session = createViewerSession();
        populateSelectors();
        enterApp(false);
      }

      function isSessionValid(s) {
        if (!s || !['viewer','admin','coordinator'].includes(s.role)) return false;
        if (s.role === 'viewer') return !!getEmployee(s.employeeId);
        const user = getUser(s.userId);
        if (!user || user.active === false || user.role !== s.role) return false;
        if (s.role === 'coordinator') return !!getTeam(user.teamId) && s.teamId === user.teamId;
        return !!getTeam(s.teamId || state.teams[0]?.id);
      }

      function showLogin() {
        $('loginScreen').hidden = false;
        $('appShell').hidden = true;
        $('accessLogin').value = '';
        $('accessPassword').value = '';
        $('restrictedLoginError').textContent = '';
        setTimeout(() => $('accessLogin').focus(), 80);
      }

      function closeRestrictedLogin() {
        $('loginScreen').hidden = true;
        $('appShell').hidden = false;
      }

      function enterViewer(employeeId = null, teamId = null, navigateToCalendar = true, preferredScope = null) {
        const scope = preferredScope === 'mine' || preferredScope === 'team'
          ? preferredScope
          : (isViewer() ? viewerScope() : rememberedViewerScope());
        try { sessionStorage.removeItem(SESSION_KEY); } catch (error) { console.warn(error); }
        session = createViewerSession(employeeId, teamId, scope);
        persistViewerSelection(session.employeeId);
        persistViewerScope(session.viewScope);
        populateSelectors();
        $('loginScreen').hidden = true;
        $('appShell').hidden = false;
        applyRoleVisibility();
        applyBranding();
        renderAll();
        if (navigateToCalendar) navigate('calendar');
      }

      function enterApp(persist = true) {
        if (persist && canEdit()) saveSession();
        $('loginScreen').hidden = true;
        $('appShell').hidden = false;
        populateSelectors();
        applyRoleVisibility();
        applyBranding();
        renderAll();
        navigate('calendar');
      }

      function applyRoleVisibility() {
        const editor = canEdit();
        const admin = isAdmin();
        const viewer = isViewer();
        $$('.editor-only').forEach(el => el.hidden = !editor);
        $$('.admin-only').forEach(el => el.hidden = !admin);
        $$('.viewer-only').forEach(el => el.hidden = !viewer);

        const employee = getEmployee(session?.employeeId);
        const user = currentUser();
        const teamName = getTeam(session?.teamId)?.name || '';
        if (viewer) {
          const teamMode = isViewerTeamMode();
          $('sidebarUserName').textContent = employee?.name || 'Colaborador';
          $('sidebarUserRole').textContent = teamMode ? 'Equipe completa · consulta' : `${employee?.role || 'Colaborador'} · consulta`;
          $('topbarRoleBadge').innerHTML = teamMode ? `${icon('users')}Equipe completa · consulta` : `${icon('eye')}Somente eu · consulta`;
          $('sessionActionBtn').innerHTML = `${icon('lock')}<span id="sessionActionLabel">Área restrita</span>`;
        } else if (admin) {
          $('sidebarUserName').textContent = user?.name || 'Administrador';
          $('sidebarUserRole').textContent = `Administrador · ${teamName}`;
          $('topbarRoleBadge').innerHTML = `${icon('lock')}Administrador`;
          $('sessionActionBtn').innerHTML = `${icon('logout')}<span id="sessionActionLabel">Sair da área restrita</span>`;
        } else {
          $('sidebarUserName').textContent = user?.name || coordinatorName(session?.teamId);
          $('sidebarUserRole').textContent = `Coordenador · ${teamName}`;
          $('topbarRoleBadge').innerHTML = `${icon('lock')}Coordenador`;
          $('sessionActionBtn').innerHTML = `${icon('logout')}<span id="sessionActionLabel">Sair da área restrita</span>`;
        }
        updateHeroTitles();
        $('sidebarUserAvatar').src = sessionAvatar();
        syncViewerScopeButtons();
        if (admin && getTeam(session.teamId)) $('adminTeamSelect').value = session.teamId;
      }

      function renderDepartmentTitle(targetId, title, focus, meta, iconName = 'calendar') {
        const target = $(targetId);
        if (!target) return;
        const parts = [title, focus, meta].filter(Boolean);
        target.setAttribute('aria-label', parts.join(' · '));
        target.innerHTML = `<span class="page-title-shell">
          <span class="page-title-icon">${icon(iconName,'icon-lg')}</span>
          <span class="page-title-copy">
            <span class="page-title-kicker">Núcleo selecionado</span>
            <span class="page-title-line"><span class="page-title-action">${esc(title)}</span><span class="team-name-chip">${esc(focus)}</span></span>
            <span class="page-title-meta">${esc(meta)}</span>
          </span>
        </span>`;
      }

      function updateHeroTitles() {
        if (!session) return;
        const teamName = getTeam(session.teamId)?.name || 'Núcleo';
        const month = capitalize(formatMonth(viewDate));
        const employees = currentTeamEmployees();
        const countLabel = `${employees.length} colaborador${employees.length === 1 ? '' : 'es'}`;
        if (isViewerPersonalMode()) {
          const employee = getEmployee(session.employeeId);
          renderDepartmentTitle('calendarHeroTitle', 'Escala individual', employee?.name || 'Minha escala', `${teamName} · ${month}`, 'eye');
        } else {
          renderDepartmentTitle('calendarHeroTitle', 'Escala mensal', teamName, `${countLabel} · ${month}`, 'calendar');
        }
        renderDepartmentTitle('matrixHeroTitle', 'Grade mensal', teamName, `${countLabel} · ${month}`, 'briefcase');
      }

      function applyBranding() {
        const name = state.settings.systemName || 'Gazin Escalas';
        const dep = state.settings.department || 'Atendimento ao Cliente';
        if ($('topbarBreadcrumb')) $('topbarBreadcrumb').textContent = `Departamento de ${dep}`;
        document.title = `${name} | ${dep}`;
        const mark = $('sidebarLogo');
        if (!mark) return;
        if (state.settings.logo && /^data:image\//.test(state.settings.logo)) {
          mark.innerHTML = `<img alt="Logo" src="${state.settings.logo}">`;
        } else {
          mark.innerHTML = `<img alt="Logo Atendimento ao Cliente" src="${DEFAULT_LOGO_MARK_SRC}">`;
        }
      }

      function renderAll() {
        renderCalendar();
        renderMatrix();
        renderEmployees();
        renderSettings();
        renderLegends();
      }

      function renderCalendar() {
        hideCalendarDayPreview();
        updateHeroTitles();
        $('monthTitleBtn').textContent = capitalize(formatMonth(viewDate));
        $('monthPicker').value = `${viewDate.getFullYear()}-${String(viewDate.getMonth()+1).padStart(2,'0')}`;
        const grid = $('calendarGrid');
        const first = startOfMonth(viewDate);
        const offset = (first.getDay() + 6) % 7;
        const start = new Date(first.getFullYear(), first.getMonth(), 1 - offset);
        const cellCount = Math.max(35, Math.ceil((offset + daysInMonth(viewDate)) / 7) * 7);
        const viewerTeamMode = isViewerTeamMode();
        const viewerPersonalMode = isViewerPersonalMode();
        let html = '';
        for (let i=0; i<cellCount; i++) {
          const date = new Date(start.getFullYear(), start.getMonth(), start.getDate()+i);
          const iso = toISO(date);
          const outside = date.getMonth() !== viewDate.getMonth();
          const weekend = date.getDay() === 0 || date.getDay() === 6;
          const entries = calendarEntriesForDay(iso);
          const max = viewerPersonalMode ? 1 : 5;
          const visible = entries.slice(0,max);
          const chips = visible.map(({emp,item}) => scheduleChip(emp,item,iso)).join('');
          const more = entries.length > max ? `<button class="more-chip" data-open-day="${iso}">+${entries.length-max} colaboradores</button>` : '';
          const emptyText = viewerPersonalMode ? 'Sem escala cadastrada' : (viewerTeamMode ? 'Ninguém em atividade' : 'Nenhum colaborador exibido');
          html += `<article class="day-cell ${outside?'outside':''} ${weekend?'weekend':''} ${sameDay(date,new Date())?'today':''}" data-date="${iso}" data-outside="${outside}">
            <div class="day-head"><span class="day-number">${date.getDate()}</span>${canEdit()?`<button class="day-add" data-open-day="${iso}" aria-label="Editar ${esc(formatDateLong(date))}">${icon('plus')}</button>`:''}</div>
            <div class="schedule-list">${chips}${more}${entries.length===0?`<div class="day-empty">${emptyText}</div>`:''}</div>
          </article>`;
        }
        grid.innerHTML = html;
        renderCalendarKpis();
      }

      function calendarEntriesForDay(iso) {
        const search = normalize($('calendarSearch')?.value || '');
        const showAbsences = Boolean($('showAbsencesToggle')?.checked);
        const viewerTeamMode = isViewerTeamMode();
        const viewerPersonalMode = isViewerPersonalMode();
        return currentTeamEmployees()
          .filter(emp => !search || normalize(`${emp.name} ${emp.code}`).includes(search))
          .map(emp => ({ emp, item: assignment(iso, emp.id) }))
          .filter(x => x.item && (viewerPersonalMode || (viewerTeamMode ? ACTIVE_STATUSES.has(x.item.status) : (showAbsences || ACTIVE_STATUSES.has(x.item.status)))))
          .sort((a,b) => {
            const aActive = ACTIVE_STATUSES.has(a.item.status) ? 0 : 1;
            const bActive = ACTIVE_STATUSES.has(b.item.status) ? 0 : 1;
            if (aActive !== bActive) return aActive - bActive;
            return a.emp.name.localeCompare(b.emp.name,'pt-BR');
          });
      }

      function scheduleChip(emp,item,iso) {
        const cfg = STATUS[item.status] || STATUS.work;
        const meta = item.shift || cfg.label;
        return `<button class="schedule-chip ${cfg.className}" data-assignment-date="${iso}" data-assignment-employee="${esc(emp.id)}" aria-label="${esc(`${emp.name} — ${cfg.label}${item.shift?` — ${item.shift}`:''}${item.note?` — ${item.note}`:''}`)}">
          <img class="avatar" src="${employeePhoto(emp)}" alt="" />
          <span class="chip-main"><span class="chip-name">${esc(firstName(emp.name))}</span><span class="chip-meta"><span class="status-dot"></span><span class="chip-time">${esc(meta)}</span>${item.note?`<span class="note-indicator">${icon('note')}</span>`:''}</span></span>
        </button>`;
      }

      function firstName(name) { return String(name||'').trim().split(/\s+/)[0] || 'Colaborador'; }

      function setupCalendarPreview() {
        if ($('calendarDayPreview')) return;
        const preview = document.createElement('div');
        preview.id = 'calendarDayPreview';
        preview.className = 'calendar-day-preview';
        preview.hidden = true;
        document.body.appendChild(preview);
        preview.addEventListener('mouseenter', cancelCalendarPreviewHide);
        preview.addEventListener('mouseleave', scheduleCalendarPreviewHide);

        const grid = $('calendarGrid');
        grid.addEventListener('mouseover', event => {
          if (!window.matchMedia('(hover: hover)').matches) return;
          const cell = event.target.closest('.day-cell[data-date]');
          if (!cell || !grid.contains(cell)) return;
          cancelCalendarPreviewHide();
          if (cell === activeCalendarPreviewCell && !$('calendarDayPreview')?.hidden) return;
          showCalendarDayPreview(cell, event);
        });
        grid.addEventListener('mouseout', event => {
          const cell = event.target.closest('.day-cell[data-date]');
          if (!cell || cell.contains(event.relatedTarget)) return;
          const preview = $('calendarDayPreview');
          if (preview?.contains(event.relatedTarget)) return;
          scheduleCalendarPreviewHide();
        });
        grid.addEventListener('focusin', event => {
          const cell = event.target.closest('.day-cell[data-date]');
          if (cell) {
            cancelCalendarPreviewHide();
            showCalendarDayPreview(cell, event);
          }
        });
        grid.addEventListener('focusout', event => {
          const nextCell = event.relatedTarget?.closest?.('.day-cell[data-date]');
          if (nextCell === activeCalendarPreviewCell) return;
          scheduleCalendarPreviewHide();
        });
        window.addEventListener('scroll', handleCalendarPreviewPageScroll, true);
        window.addEventListener('resize', hideCalendarDayPreview);
      }

      function showCalendarDayPreview(cell, event = null) {
        const preview = $('calendarDayPreview');
        if (!preview || !cell?.dataset.date) return;
        cancelCalendarPreviewHide();
        activeCalendarPreviewCell = cell;
        const html = calendarDayPreviewHTML(cell.dataset.date);
        if (!html) {
          hideCalendarDayPreview();
          return;
        }
        preview.innerHTML = html;
        preview.hidden = false;
        positionCalendarDayPreview(event, cell);
      }

      function scheduleCalendarPreviewHide() {
        clearTimeout(calendarPreviewCloseTimer);
        calendarPreviewCloseTimer = setTimeout(hideCalendarDayPreview, 320);
      }

      function cancelCalendarPreviewHide() {
        clearTimeout(calendarPreviewCloseTimer);
        calendarPreviewCloseTimer = null;
      }

      function hideCalendarDayPreview() {
        cancelCalendarPreviewHide();
        const preview = $('calendarDayPreview');
        if (preview) preview.hidden = true;
        activeCalendarPreviewCell = null;
      }

      function handleCalendarPreviewPageScroll(event) {
        const preview = $('calendarDayPreview');
        const target = event.target;
        if (preview && !preview.hidden && target instanceof Node && preview.contains(target)) return;
        hideCalendarDayPreview();
      }

      function positionCalendarDayPreview(event, cell) {
        const preview = $('calendarDayPreview');
        if (!preview || preview.hidden) return;
        const width = Math.min(336, window.innerWidth - 24);
        const pointerX = typeof event?.clientX === 'number' ? event.clientX : null;
        const pointerY = typeof event?.clientY === 'number' ? event.clientY : null;
        const rect = cell.getBoundingClientRect();
        const sourceX = pointerX ?? rect.right;
        const sourceY = pointerY ?? rect.top + 18;
        const height = Math.min(preview.offsetHeight || 260, window.innerHeight - 24);
        let left = sourceX + 16;
        let top = sourceY + 16;
        if (left + width > window.innerWidth - 12) left = Math.max(12, sourceX - width - 16);
        if (top + height > window.innerHeight - 12) top = Math.max(12, window.innerHeight - height - 12);
        preview.style.width = `${width}px`;
        preview.style.left = `${left}px`;
        preview.style.top = `${top}px`;
      }

      function calendarDayPreviewHTML(iso) {
        const date = fromISO(iso);
        const entries = calendarEntriesForDay(iso);
        const activeEntries = entries.filter(({item}) => ACTIVE_STATUSES.has(item.status));
        const noteCount = entries.filter(({item}) => item.note).length;
        const title = capitalize(formatDateLong(date));
        const summary = `${activeEntries.length} em jornada${noteCount ? ` · ${noteCount} observação${noteCount===1?'':'ões'}` : ''}`;
        if (!entries.length) {
          return '';
        }
        const rows = entries.slice(0,7).map(({emp,item}) => {
          const cfg = STATUS[item.status] || STATUS.work;
          return `<div class="calendar-preview-row ${cfg.className}">
            <img class="avatar sm" src="${employeePhoto(emp)}" alt="" />
            <div class="calendar-preview-main"><strong>${esc(emp.name)}</strong><span><span class="status-dot"></span>${esc(cfg.label)}${item.shift ? ` · ${esc(item.shift)}` : ''}</span>${item.note ? `<em>${esc(item.note)}</em>` : ''}</div>
          </div>`;
        }).join('');
        const more = entries.length > 7 ? `<div class="calendar-preview-more">+${entries.length - 7} colaborador${entries.length - 7 === 1 ? '' : 'es'}</div>` : '';
        return `<div class="calendar-preview-head"><strong>${esc(title)}</strong><span>${esc(summary)}</span></div><div class="calendar-preview-list">${rows}${more}</div>`;
      }

      function renderCalendarKpis() {
        const y = viewDate.getFullYear(), m = viewDate.getMonth();
        const employees = currentTeamEmployees();
        let active = 0, off = 0, notes = 0;
        const coveredDays = new Set();
        for (let d=1; d<=daysInMonth(viewDate); d++) {
          const iso = toISO(new Date(y,m,d));
          employees.forEach(emp => {
            const item = assignment(iso,emp.id);
            if (!item) return;
            if (ACTIVE_STATUSES.has(item.status)) { active++; coveredDays.add(iso); }
            if (item.status === 'off') off++;
            if (item.note) notes++;
          });
        }
        const cards = [
          ['users',isViewerPersonalMode()?'Perfil':'Colaboradores',isViewerPersonalMode()?1:employees.length],
          ['calendar','Dias com cobertura',coveredDays.size],
          ['briefcase','Jornadas escaladas',active],
          ['clock','Folgas registradas',off],
          ['note','Observações',notes]
        ];
        $('calendarKpis').innerHTML = cards.map(([ico,label,value])=>`<article class="kpi-card card"><div><small>${esc(label)}</small><strong>${esc(value)}</strong></div><div class="kpi-icon">${icon(ico,'icon-lg')}</div></article>`).join('');
      }

      function renderLegends() {
        const html = Object.entries(STATUS).map(([key,cfg])=>`<span class="legend-item ${cfg.className}"><span class="status-dot"></span>${esc(cfg.label)}</span>`).join('');
        $('statusLegend').innerHTML = html;
        $('matrixLegend').innerHTML = html;
      }

      function renderMatrix() {
        updateHeroTitles();
        $('matrixMonthTitle').textContent = capitalize(formatMonth(viewDate));
        const search = normalize($('matrixSearch').value);
        const employees = currentTeamEmployees().filter(e => !search || normalize(`${e.name} ${e.code}`).includes(search));
        const days = daysInMonth(viewDate);
        let head = '<thead><tr><th class="employee-col">Colaborador</th>';
        for (let d=1; d<=days; d++) {
          const date = new Date(viewDate.getFullYear(),viewDate.getMonth(),d);
          head += `<th><div class="day-head-mini"><strong>${d}</strong><span>${WEEKDAY_SHORT[date.getDay()]}</span></div></th>`;
        }
        head += '</tr></thead>';
        let body = '<tbody>';
        employees.forEach(emp => {
          body += `<tr><th class="employee-col"><div class="matrix-employee"><img class="avatar" src="${employeePhoto(emp)}" alt=""><div><strong>${esc(emp.name)}</strong><span>${esc(emp.defaultShift || 'Sem jornada padrão')}</span></div></div></th>`;
          for (let d=1; d<=days; d++) {
            const date = new Date(viewDate.getFullYear(),viewDate.getMonth(),d);
            const iso = toISO(date);
            const item = assignment(iso,emp.id);
            const weekend = date.getDay()===0 || date.getDay()===6;
            if (item) {
              const cfg = STATUS[item.status] || STATUS.work;
              body += `<td class="matrix-cell ${weekend?'weekend':''}"><button class="matrix-status ${cfg.className}" data-assignment-date="${iso}" data-assignment-employee="${esc(emp.id)}" title="${esc(`${cfg.label}${item.shift?` · ${item.shift}`:''}${item.note?` · ${item.note}`:''}`)}">${cfg.short}</button></td>`;
            } else {
              body += `<td class="matrix-cell ${weekend?'weekend':''}"><button class="matrix-empty" data-assignment-date="${iso}" data-assignment-employee="${esc(emp.id)}" aria-label="Sem escala">${canEdit()?'+':'—'}</button></td>`;
            }
          }
          body += '</tr>';
        });
        body += '</tbody>';
        $('matrixTable').innerHTML = head + body;
        renderWeeklyHoursSummary(employees);
      }

      function renderWeeklyHoursSummary(employees) {
        const target = weeklyTargetMinutes();
        const targetDays = weeklyWorkDaysTarget();
        const weeks = monthWeeks(viewDate);
        const targetLabel = formatMinutes(target);
        const container = $('weeklyHoursSummary');
        if (!container) return;
        if (!employees.length) {
          container.innerHTML = `<div class="empty-state"><div class="empty-icon">${icon('clock','icon-lg')}</div><h3>Nenhum colaborador exibido</h3></div>`;
          return;
        }
        let attentionCount = 0;
        const weekCards = weeks.map((week, index) => {
          const rows = employees.map(employee => {
            const minutes = weeklyEmployeeMinutes(employee, week);
            const activeDays = weeklyEmployeeActiveDays(employee, week);
            const difference = minutes - target;
            const overDays = activeDays > targetDays;
            const statusClass = minutes === 0 ? 'empty' : (overDays || difference > 0 ? 'high' : (difference === 0 ? 'ok' : 'low'));
            const statusLabel = minutes === 0 ? 'Sem horas' : (overDays ? `${activeDays}/${targetDays} dias` : formatDifference(difference));
            if (minutes > 0 && (difference !== 0 || overDays)) attentionCount++;
            return `<div class="weekly-employee-row">
              <div class="weekly-employee-main"><img class="avatar" src="${employeePhoto(employee)}" alt=""><div><strong>${esc(employee.name)}</strong><span>${esc(employee.defaultShift || state.settings.defaultShift || 'Sem jornada padrão')} · ${activeDays} dia${activeDays===1?'':'s'} ativo${activeDays===1?'':'s'}</span></div></div>
              <div class="weekly-hours-value ${statusClass}"><strong>${formatMinutes(minutes)}</strong><span>${esc(statusLabel)}</span></div>
            </div>`;
          }).join('');
          return `<article class="weekly-card">
            <div class="weekly-card-head"><strong>Semana ${index + 1}</strong><span>${formatShortDate(week.start)} a ${formatShortDate(week.end)}</span></div>
            <div class="weekly-employee-list">${rows}</div>
          </article>`;
        }).join('');
        container.innerHTML = `<div class="weekly-hours-head">
          <div><h3>Horas semanais por colaborador</h3><p>${esc(getTeam(session?.teamId)?.name || 'Equipe')} · ${capitalize(formatMonth(viewDate))}</p></div>
          <div class="weekly-target-group"><span class="weekly-target-badge">${icon('clock')}${esc(workRegimeLabel())} · ${esc(targetLabel)}</span><span class="weekly-target-badge">${icon('calendar')}${targetDays} dias/semana</span></div>
        </div><div class="weekly-rule-strip"><span>Intervalo descontado em jornadas acima de 6h: ${breakMinutes()} min</span><strong>${attentionCount} ajuste${attentionCount===1?'':'s'} para revisar</strong></div><div class="weekly-hours-grid">${weekCards}</div>`;
      }

      function renderEmployees() {
        if (!session || !canEdit()) return;
        const term = normalize($('employeeSearch').value);
        const employees = teamAllEmployees().filter(e => !term || normalize(`${e.name} ${e.code} ${e.email}`).includes(term));
        $('employeeCountBadge').innerHTML = `${icon('users')}${employees.length} colaborador${employees.length===1?'':'es'}`;
        if (!employees.length) {
          $('employeeGrid').innerHTML = `<div class="empty-state card" style="grid-column:1/-1"><div class="empty-icon">${icon('users','icon-lg')}</div><h3>Nenhum colaborador encontrado</h3></div>`;
          return;
        }
        $('employeeGrid').innerHTML = employees.map(emp => `<article class="employee-card card">
          <div class="employee-top"><img class="avatar" src="${employeePhoto(emp)}" alt="Foto de ${esc(emp.name)}"><div class="employee-info"><h3>${esc(emp.name)}</h3><p>${esc(emp.role || 'Colaborador(a)')}${emp.code ? ` · ${esc(emp.code)}` : ''}</p></div></div>
          <div class="employee-meta"><div><span>Jornada padrão</span><strong>${esc(emp.defaultShift || 'Não informada')}</strong></div><div><span>Contato</span><strong>${esc(emp.phone || 'Não informado')}</strong></div></div>
          <div class="employee-actions"><button class="btn btn-secondary btn-sm" data-edit-employee="${esc(emp.id)}">${icon('edit')}Editar</button><button class="btn btn-danger btn-sm" data-delete-employee="${esc(emp.id)}">${icon('trash')}Excluir</button></div>
        </article>`).join('');
      }

      function renderSettings() {
        if (!session || !isAdmin()) return;
        $('settingSystemName').value = state.settings.systemName || '';
        $('settingDepartment').value = state.settings.department || '';
        $('settingWorkRegime').value = state.settings.workRegime || DEFAULT_WORK_REGIME;
        $('settingDefaultShift').value = state.settings.defaultShift || DEFAULT_SHIFT;
        $('settingWeeklyTarget').value = state.settings.weeklyTarget || DEFAULT_WEEKLY_TARGET;
        $('settingWeeklyWorkDays').value = weeklyWorkDaysTarget();
        $('settingBreakMinutes').value = breakMinutes();
        $('logoPreview').innerHTML = state.settings.logo && /^data:image\//.test(state.settings.logo)
          ? `<img src="${state.settings.logo}" alt="Logo atual">`
          : `<img src="${DEFAULT_LOGO_SRC}" alt="Logo padrão">`;
        $('accessAccountList').innerHTML = (state.users || []).filter(user => user.active !== false).map(user => {
          const permission = user.role === 'admin' ? 'Todos os núcleos' : (getTeam(user.teamId)?.name || 'Núcleo não definido');
          const roleLabel = user.role === 'admin' ? 'Administrador' : 'Coordenador';
          return `<div class="action-row"><div><strong>${esc(user.name)}</strong><span>${esc(roleLabel)} · ${esc(permission)}</span></div><span class="role-badge">${icon(user.role === 'admin' ? 'lock' : 'users')}${esc(user.username)}</span></div>`;
        }).join('');
        updateStorageMeter();
        syncSmartSelect($('settingWorkRegime'));
      }

      function updateStorageMeter() {
        const bytes = new Blob([JSON.stringify(state)]).size;
        const kb = bytes / 1024;
        const percent = Math.min(100, (bytes / (5 * 1024 * 1024)) * 100);
        if ($('storageBar')) $('storageBar').style.width = `${percent}%`;
        if ($('storageUsed')) $('storageUsed').textContent = `${kb < 1024 ? kb.toFixed(1)+' KB' : (kb/1024).toFixed(2)+' MB'} usados`;
      }

      function navigate(page) {
        if (isViewer() && ['employees','data'].includes(page)) page = 'calendar';
        if (!isAdmin() && page === 'data') page = 'calendar';
        closeSmartSelects();
        $$('.page').forEach(p => p.classList.toggle('active', p.id === `page-${page}`));
        $$('.nav-btn[data-page]').forEach(btn => btn.classList.toggle('active', btn.dataset.page === page));
        const titles = {calendar:'Escala mensal',matrix:'Grade da equipe',employees:'Colaboradores',data:'Dados da escala'};
        if ($('topbarPageTitle')) $('topbarPageTitle').textContent = titles[page] || 'Gazin Escalas';
        closeSidebar();
        if (page === 'calendar') renderCalendar();
        if (page === 'matrix') renderMatrix();
        if (page === 'employees') renderEmployees();
        if (page === 'data') renderSettings();
      }

      function buildStatusOptions() {
        const options = Object.entries(STATUS).map(([value,cfg]) => `<option value="${value}">${esc(cfg.label)}</option>`).join('');
        $('bulkStatus').innerHTML = options;
      }

      function buildBulkWeekdays() {
        const ordered = [1,2,3,4,5,6,0];
        $('bulkWeekdays').innerHTML = ordered.map(d => `<label><input type="checkbox" value="${d}" ${d>=1&&d<=5?'checked':''}><span>${WEEKDAY_SHORT[d]}</span></label>`).join('');
      }

      function openDayModal(iso) {
        const date = fromISO(iso);
        if (date.getMonth() !== viewDate.getMonth() || date.getFullYear() !== viewDate.getFullYear()) {
          viewDate = startOfMonth(date);
          renderCalendar();
          renderMatrix();
        }
        selectedDayISO = iso;
        $('dayModalTitle').textContent = canEdit() ? 'Editar escala do dia' : (isViewerTeamMode() ? 'Equipe em atividade' : 'Minha escala do dia');
        $('dayModalSubtitle').textContent = capitalize(formatDateLong(date));
        const closeButton = $('dayModalBackdrop').querySelector('.modal-foot .btn-secondary');
        if (closeButton) closeButton.textContent = canEdit() ? 'Cancelar' : 'Fechar';

        if (isViewer()) {
          const personalMode = isViewerPersonalMode();
          const entries = currentTeamEmployees()
            .map(emp => ({ emp, item: assignment(iso, emp.id) }))
            .filter(({ item }) => item && (personalMode || ACTIVE_STATUSES.has(item.status)));

          if (!entries.length) {
            const title = personalMode ? 'Sem escala cadastrada' : 'Nenhum colaborador em atividade';
            const message = personalMode
              ? 'Não há lançamento para a sua escala nesta data.'
              : 'Nenhum membro da equipe está marcado como trabalho, home office, plantão ou treinamento nesta data.';
            $('dayEmployeeList').innerHTML = `<div class="empty-state card"><div class="empty-icon">${icon('calendar','icon-lg')}</div><h3>${title}</h3><p>${message}</p></div>`;
          } else {
            const summary = personalMode ? '' : `<div class="viewer-day-summary">${icon('users')}<strong>${entries.length} colaborador${entries.length === 1 ? '' : 'es'} em atividade</strong></div>`;
            const cards = entries.map(({ emp, item }) => {
              const cfg = STATUS[item.status] || STATUS.work;
              return `<article class="viewer-day-card">
                <div class="detail-profile"><img class="avatar lg" src="${employeePhoto(emp)}" alt="Foto de ${esc(emp.name)}"><div><h4>${esc(emp.name)}</h4><p>${esc(emp.role || 'Colaborador')} · ${esc(getTeam(emp.teamId)?.name || '')}</p></div></div>
                <div class="detail-grid"><div class="detail-item"><span>Status</span><strong><span class="status-badge ${cfg.className}"><span class="status-dot"></span>${esc(cfg.label)}</span></strong></div><div class="detail-item"><span>Jornada</span><strong>${esc(item.shift || 'Não se aplica')}</strong></div></div>
                ${item.note ? `<div class="detail-note"><strong>Observação do dia</strong><br>${esc(item.note)}</div>` : ''}
              </article>`;
            }).join('');
            $('dayEmployeeList').innerHTML = `${summary}<div class="viewer-day-list">${cards}</div>`;
          }
          openModal('dayModalBackdrop');
          return;
        }

        const employees = teamAllEmployees();
        $('dayEmployeeList').innerHTML = employees.map(emp => {
          const item = assignment(iso,emp.id);
          const active = !!item;
          const status = item?.status || 'work';
          const shift = item?.shift ?? emp.defaultShift ?? state.settings.defaultShift;
          const note = item?.note || '';
          const options = Object.entries(STATUS).map(([key,cfg]) => `<option value="${key}" ${key===status?'selected':''}>${esc(cfg.label)}</option>`).join('');
          return `<div class="employee-day-row ${active?'':'off-row'}" data-day-row="${esc(emp.id)}">
            <img class="avatar" src="${employeePhoto(emp)}" alt="">
            <div class="employee-day-name"><label class="check-box"><input class="day-enable" type="checkbox" ${active?'checked':''}><span><strong>${esc(emp.name)}</strong><span>${esc(emp.defaultShift || 'Sem jornada padrão')}</span></span></label></div>
            <select class="day-status" ${active?'':'disabled'}>${options}</select>
            <input class="day-shift shift-input" value="${esc(shift)}" placeholder="Ex.: 08:00 - 17:20" maxlength="30" autocomplete="off" ${active?'':'disabled'}>
            <input class="day-note" value="${esc(note)}" placeholder="Observação" ${active?'':'disabled'}>
          </div>`;
        }).join('');
        enhanceSelects($('dayEmployeeList'));
        openModal('dayModalBackdrop');
      }

      function saveDay() {
        if (!selectedDayISO || !canEdit()) return;
        state.schedules[selectedDayISO] ||= {};
        $$('#dayEmployeeList [data-day-row]').forEach(row => {
          const employeeId = row.dataset.dayRow;
          const enabled = row.querySelector('.day-enable').checked;
          if (!enabled) { delete state.schedules[selectedDayISO][employeeId]; return; }
          const status = row.querySelector('.day-status').value;
          let shift = row.querySelector('.day-shift').value.trim();
          const note = row.querySelector('.day-note').value.trim();
          if (['off','vacation','bank'].includes(status)) shift = '';
          state.schedules[selectedDayISO][employeeId] = { status, shift, note };
        });
        if (Object.keys(state.schedules[selectedDayISO]).length === 0) delete state.schedules[selectedDayISO];
        saveState();
        closeModal('dayModalBackdrop');
        renderCalendar();
        renderMatrix();
        toast('Escala atualizada', `Os lançamentos de ${capitalize(formatDateLong(fromISO(selectedDayISO)))} foram salvos.`, 'success');
      }

      function openAssignmentModal(iso, employeeId) {
        const emp = getEmployee(employeeId);
        if (!canAccessEmployee(emp)) return;
        const item = assignment(iso,employeeId);
        const date = fromISO(iso);
        editingAssignment = { iso, employeeId };
        $('assignmentModalSubtitle').textContent = capitalize(formatDateLong(date));
        if (isViewer()) {
          $('assignmentModalTitle').textContent = 'Detalhes da escala';
          if (!item) {
            $('assignmentModalBody').innerHTML = `<div class="empty-state"><div class="empty-icon">${icon('calendar','icon-lg')}</div><h3>Sem escala cadastrada</h3><p>Não existe um lançamento para esta data.</p></div>`;
          } else {
            const cfg = STATUS[item.status] || STATUS.work;
            $('assignmentModalBody').innerHTML = `<div class="detail-profile"><img class="avatar lg" src="${employeePhoto(emp)}" alt=""><div><h4>${esc(emp.name)}</h4><p>${esc(emp.role)} · ${esc(getTeam(emp.teamId)?.name || '')}</p></div></div><div class="detail-grid"><div class="detail-item"><span>Status</span><strong><span class="status-badge ${cfg.className}"><span class="status-dot"></span>${esc(cfg.label)}</span></strong></div><div class="detail-item"><span>Jornada</span><strong>${esc(item.shift || 'Não se aplica')}</strong></div></div>${item.note?`<div class="detail-note"><strong>Observação</strong><br>${esc(item.note)}</div>`:''}`;
          }
          $('assignmentModalFoot').innerHTML = `<button class="btn btn-secondary" data-close-modal="assignmentModalBackdrop">Fechar</button>`;
        } else {
          $('assignmentModalTitle').textContent = item ? 'Editar lançamento' : 'Adicionar lançamento';
          const selectedStatus = item?.status || 'work';
          const options = Object.entries(STATUS).map(([key,cfg])=>`<option value="${key}" ${key===selectedStatus?'selected':''}>${esc(cfg.label)}</option>`).join('');
          $('assignmentModalBody').innerHTML = `<div class="detail-profile"><img class="avatar lg" src="${employeePhoto(emp)}" alt=""><div><h4>${esc(emp.name)}</h4><p>${esc(emp.role)} · ${esc(emp.code)}</p></div></div><div class="form-grid"><div class="form-field"><label for="assignmentStatus">Status</label><select id="assignmentStatus">${options}</select></div><div class="form-field"><label for="assignmentShift">Jornada</label><input id="assignmentShift" class="shift-input" value="${esc(item?.shift ?? emp.defaultShift ?? '')}" placeholder="Ex.: 08:00 - 17:20" maxlength="30" autocomplete="off"></div><div class="form-field full"><label for="assignmentNote">Observação</label><textarea id="assignmentNote" placeholder="Observação opcional">${esc(item?.note || '')}</textarea></div></div>`;
          $('assignmentModalFoot').innerHTML = `${item?`<button class="btn btn-danger" id="deleteAssignmentBtn">${icon('trash')}Excluir lançamento</button>`:''}<button class="btn btn-secondary" data-close-modal="assignmentModalBackdrop">Cancelar</button><button class="btn btn-primary" id="saveAssignmentBtn">${icon('check')}Salvar</button>`;
          enhanceSelects($('assignmentModalBody'));
        }
        openModal('assignmentModalBackdrop');
      }

      function saveAssignment() {
        if (!editingAssignment || !canEdit()) return;
        const { iso, employeeId } = editingAssignment;
        const status = $('assignmentStatus').value;
        let shift = $('assignmentShift').value.trim();
        const note = $('assignmentNote').value.trim();
        if (['off','vacation','bank'].includes(status)) shift = '';
        state.schedules[iso] ||= {};
        state.schedules[iso][employeeId] = { status, shift, note };
        saveState(); closeModal('assignmentModalBackdrop'); renderCalendar(); renderMatrix();
        toast('Lançamento salvo', 'A escala do colaborador foi atualizada.', 'success');
      }

      function deleteAssignment() {
        if (!editingAssignment || !canEdit()) return;
        const { iso, employeeId } = editingAssignment;
        if (!confirm('Excluir este lançamento da escala?')) return;
        if (state.schedules[iso]) {
          delete state.schedules[iso][employeeId];
          if (!Object.keys(state.schedules[iso]).length) delete state.schedules[iso];
        }
        saveState(); closeModal('assignmentModalBackdrop'); renderCalendar(); renderMatrix();
        toast('Lançamento removido', 'A data ficou sem escala para esse colaborador.', 'success');
      }

      function openBulkModal() {
        if (!canEdit()) return;
        const first = startOfMonth(viewDate);
        const last = new Date(viewDate.getFullYear(),viewDate.getMonth()+1,0);
        $('bulkStart').value = toISO(first);
        $('bulkEnd').value = toISO(last);
        $('bulkShift').value = state.settings.defaultShift || '08:00 - 17:20';
        $('bulkStatus').value = 'work';
        $('bulkNote').value = '';
        $('bulkPreserve').checked = true;
        $('bulkEmployeeGrid').innerHTML = teamAllEmployees().map(emp=>`<label class="employee-check"><input type="checkbox" value="${esc(emp.id)}" checked><img class="avatar" src="${employeePhoto(emp)}" alt=""><strong>${esc(emp.name)}</strong></label>`).join('');
        openModal('bulkModalBackdrop');
      }

      function applyBulk() {
        const start = fromISO($('bulkStart').value);
        const end = fromISO($('bulkEnd').value);
        if (isNaN(start) || isNaN(end) || start > end) { toast('Período inválido','Confira as datas inicial e final.','error'); return; }
        const weekdays = new Set($$('#bulkWeekdays input:checked').map(i=>Number(i.value)));
        const employees = $$('#bulkEmployeeGrid input:checked').map(i=>i.value);
        if (!weekdays.size || !employees.length) { toast('Seleção incompleta','Escolha pelo menos um dia da semana e um colaborador.','error'); return; }
        const status = $('bulkStatus').value;
        let shift = $('bulkShift').value.trim();
        if (['off','vacation','bank'].includes(status)) shift = '';
        const note = $('bulkNote').value.trim();
        const preserve = $('bulkPreserve').checked;
        let changed = 0;
        for (let cursor = new Date(start); cursor <= end; cursor.setDate(cursor.getDate()+1)) {
          if (!weekdays.has(cursor.getDay())) continue;
          const iso = toISO(cursor);
          state.schedules[iso] ||= {};
          employees.forEach(employeeId => {
            if (preserve && state.schedules[iso][employeeId]) return;
            state.schedules[iso][employeeId] = { status, shift, note };
            changed++;
          });
        }
        saveState(); closeModal('bulkModalBackdrop'); renderCalendar(); renderMatrix();
        toast('Preenchimento concluído', `${changed} lançamento${changed===1?' foi aplicado':'s foram aplicados'} à escala.`, 'success');
      }

      function openEmployeeModal(employeeId = null) {
        if (!canEdit()) return;
        const emp = employeeId ? getEmployee(employeeId) : null;
        if (emp && !canAccessEmployee(emp)) return;
        $('employeeModalTitle').textContent = emp ? 'Editar colaborador' : 'Novo colaborador';
        $('employeeId').value = emp?.id || '';
        $('employeeName').value = emp?.name || '';
        $('employeeCode').value = emp?.code || '';
        $('employeeRole').value = emp?.role || 'Agente de Atendimento';
        $('employeeEmail').value = emp?.email || '';
        $('employeeShift').value = emp?.defaultShift || state.settings.defaultShift || '';
        $('employeePhone').value = emp?.phone || '';
        employeePhotoDraft = emp?.photo || null;
        $('employeePhotoPreview').src = emp ? employeePhoto(emp) : avatarData('Novo Colaborador','#0b6be7');
        openModal('employeeModalBackdrop');
      }

      function saveEmployee() {
        const form = $('employeeForm');
        if (!form.reportValidity()) return;
        const id = $('employeeId').value || `emp-${Date.now().toString(36)}`;
        const existing = getEmployee(id);
        const name = $('employeeName').value.trim();
        const data = {
          id,
          teamId: session.teamId,
          name,
          code: $('employeeCode').value.trim(),
          role: $('employeeRole').value.trim() || 'Agente de Atendimento',
          email: $('employeeEmail').value.trim(),
          phone: $('employeePhone').value.trim(),
          defaultShift: $('employeeShift').value.trim(),
          photo: employeePhotoDraft,
          color: existing?.color || randomColor(name)
        };
        if (existing) Object.assign(existing,data); else state.employees.push(data);
        saveState(); populateSelectors(); closeModal('employeeModalBackdrop'); renderEmployees(); renderCalendar(); renderMatrix();
        toast(existing?'Colaborador atualizado':'Colaborador cadastrado', `${name} já está disponível na escala.`, 'success');
      }

      function deleteEmployee(id) {
        const emp = getEmployee(id); if (!canAccessEmployee(emp)) return;
        if (!confirm(`Excluir ${emp.name}? Os lançamentos de escala desse colaborador também serão removidos.`)) return;
        state.employees = state.employees.filter(e => e.id !== id);
        Object.keys(state.schedules).forEach(iso => {
          delete state.schedules[iso][id];
          if (!Object.keys(state.schedules[iso]).length) delete state.schedules[iso];
        });
        if (isViewer() && session.employeeId === id) session = createViewerSession(null, emp.teamId);
        saveState(); populateSelectors(); renderEmployees(); renderCalendar(); renderMatrix();
        toast('Colaborador excluído', 'O cadastro e seus lançamentos foram removidos.', 'success');
      }

      function randomColor(seed) {
        const colors = ['#0b6be7','#7754d8','#087f9b','#d47b05','#cf2d3a','#168b5a','#0758bd','#9a5a15','#b7438e','#49647f'];
        let hash = 0; for (const ch of seed) hash = ((hash<<5)-hash)+ch.charCodeAt(0);
        return colors[Math.abs(hash)%colors.length];
      }

      async function resizeImage(file, max = 360, quality = .82) {
        if (!file.type.startsWith('image/')) throw new Error('Arquivo não é uma imagem');
        const dataUrl = await readFile(file);
        const image = await loadImage(dataUrl);
        const scale = Math.min(1, max / Math.max(image.width,image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width*scale));
        canvas.height = Math.max(1, Math.round(image.height*scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(image,0,0,canvas.width,canvas.height);
        return canvas.toDataURL('image/jpeg',quality);
      }
      function readFile(file) { return new Promise((resolve,reject)=>{ const r = new FileReader(); r.onload=()=>resolve(r.result); r.onerror=reject; r.readAsDataURL(file); }); }
      function loadImage(src) { return new Promise((resolve,reject)=>{ const i = new Image(); i.onload=()=>resolve(i); i.onerror=reject; i.src=src; }); }

      function saveSettings() {
        if (!isAdmin()) return;
        state.settings.systemName = $('settingSystemName').value.trim() || 'Gazin Escalas';
        state.settings.department = $('settingDepartment').value.trim() || 'Atendimento ao Cliente';
        state.settings.workRegime = $('settingWorkRegime').value || DEFAULT_WORK_REGIME;
        state.settings.defaultShift = $('settingDefaultShift').value.trim() || DEFAULT_SHIFT;
        state.settings.weeklyTarget = $('settingWeeklyTarget').value.trim() || DEFAULT_WEEKLY_TARGET;
        const workDaysValue = $('settingWeeklyWorkDays').value.trim();
        const breakValue = $('settingBreakMinutes').value.trim();
        state.settings.weeklyWorkDays = Math.max(1, Math.min(7, Number(workDaysValue) || DEFAULT_WEEKLY_WORK_DAYS));
        state.settings.breakMinutes = breakValue === '' ? DEFAULT_BREAK_MINUTES : Math.max(0, Math.min(240, Number(breakValue) || 0));
        saveState(); applyBranding();
        renderMatrix();
        toast('Identidade salva','Os padrões da escala foram atualizados.','success');
      }

      function applyWorkRegimePreset() {
        const regime = $('settingWorkRegime').value;
        if (regime === '5x2') {
          $('settingWeeklyTarget').value = '40:00';
          $('settingWeeklyWorkDays').value = '5';
          $('settingBreakMinutes').value = '60';
          if (!$('settingDefaultShift').value || $('settingDefaultShift').value === '08:00 - 17:20') $('settingDefaultShift').value = '08:00 - 17:00';
        } else if (regime === '6x1') {
          $('settingWeeklyTarget').value = '44:00';
          $('settingWeeklyWorkDays').value = '6';
          $('settingBreakMinutes').value = '60';
        }
      }

      function exportJSON() {
        downloadBlob(JSON.stringify(state,null,2), `backup_gazin_escalas_${toISO(new Date())}.json`, 'application/json;charset=utf-8');
      }

      function exportCSV() {
        const rows = [['Data','Dia da semana','Equipe','Matrícula','Colaborador','Status','Jornada','Observação']];
        const days = daysInMonth(viewDate);
        const employees = isViewer() ? currentTeamEmployees() : teamAllEmployees();
        for (let d=1; d<=days; d++) {
          const date = new Date(viewDate.getFullYear(),viewDate.getMonth(),d);
          const iso = toISO(date);
          employees.forEach(emp => {
            const item = assignment(iso,emp.id);
            if (!item) return;
            rows.push([iso,WEEKDAY_NAMES[date.getDay()],getTeam(emp.teamId)?.name||'',emp.code,emp.name,STATUS[item.status]?.label||item.status,item.shift||'',item.note||'']);
          });
        }
        const csv = '\ufeff' + rows.map(row => row.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(';')).join('\r\n');
        downloadBlob(csv, `escala_${slug(getTeam(session.teamId)?.name || 'equipe')}_${viewDate.getFullYear()}_${String(viewDate.getMonth()+1).padStart(2,'0')}.csv`, 'text/csv;charset=utf-8');
      }

      function slug(text) { return normalize(text).replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,''); }
      function downloadBlob(content, name, type) {
        const blob = new Blob([content],{type});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href=url; a.download=name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
      }

      async function importJSONFile(file) {
        try {
          const text = await file.text();
          const parsed = JSON.parse(text);
          if (!validateState(parsed)) throw new Error('Estrutura de backup inválida');
          if (!confirm('Importar este backup substituirá todos os dados locais. Deseja continuar?')) return;
          state = migrateState(parsed);
          saveState(); clearSession();
          toast('Backup importado','Os dados foram carregados. Entre novamente para continuar.','success');
          setTimeout(()=>location.reload(),350);
        } catch (error) {
          toast('Falha na importação', error.message || 'O arquivo selecionado não é um backup válido.', 'error');
        }
      }

      function resetDemo() {
        if (!confirm('Restaurar a base local? Todas as alterações locais serão apagadas.')) return;
        state = createDemoState(); saveState(); clearSession(); try { localStorage.removeItem(VIEWER_KEY); localStorage.removeItem(VIEWER_SCOPE_KEY); } catch {} location.reload();
      }

      function openModal(id) {
        const el = $(id); if (!el) return;
        el.classList.add('open'); el.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden';
      }
      function closeModal(id) {
        const el = $(id); if (!el) return;
        el.classList.remove('open'); el.setAttribute('aria-hidden','true');
        if (!$$('.modal-backdrop.open').length) document.body.style.overflow='';
      }

      function toast(title,message,type='') {
        const node = document.createElement('div'); node.className = `toast ${type}`;
        node.innerHTML = `${icon(type==='error'?'alert':'check')}<div><strong>${esc(title)}</strong><span>${esc(message)}</span></div>`;
        $('toastStack').appendChild(node);
        setTimeout(()=>{ node.style.opacity='0'; node.style.transform='translateY(8px)'; setTimeout(()=>node.remove(),220); },4200);
      }

      function openSidebar() { $('sidebar').classList.add('open'); $('sidebarOverlay').classList.add('open'); }
      function closeSidebar() { $('sidebar').classList.remove('open'); $('sidebarOverlay').classList.remove('open'); }

      function bindEvents() {
        $('togglePassword').addEventListener('click', () => {
          const input = $('accessPassword'); input.type = input.type === 'password' ? 'text' : 'password';
          $('togglePassword').innerHTML = icon(input.type === 'password' ? 'eye' : 'eye-off');
        });
        $('restrictedLoginForm').addEventListener('submit', e => {
          e.preventDefault();
          const login = normalize($('accessLogin').value);
          const password = $('accessPassword').value;
          const user = (state.users || []).find(item => item.active !== false && (normalize(item.username) === login || normalize(item.email) === login) && item.password === password);
          if (!user) {
            $('restrictedLoginError').textContent = 'Usuário ou senha inválidos. Verifique os dados e tente novamente.';
            return;
          }
          $('restrictedLoginError').textContent = '';
          const preferredTeam = session?.teamId;
          session = {
            role:user.role,
            userId:user.id,
            teamId:user.role === 'admin' ? (getTeam(preferredTeam)?.id || state.teams[0]?.id || null) : user.teamId
          };
          enterApp();
        });
        $('backToViewerBtn').addEventListener('click', closeRestrictedLogin);
        $('viewerRestrictedBtn').addEventListener('click', showLogin);
        $('themeToggle').addEventListener('click', toggleTheme);
        $('sessionActionBtn').addEventListener('click', () => {
          closeSidebar();
          if (canEdit()) enterViewer();
          else showLogin();
        });
        $('viewerTeamSelect').addEventListener('change', e => {
          if (!isViewer()) return;
          const employeeId = populateViewerEmployees(e.target.value);
          enterViewer(employeeId, e.target.value, false, viewerScope());
        });
        $('viewerEmployeeSelect').addEventListener('change', e => {
          if (!isViewer() || !e.target.value) return;
          enterViewer(e.target.value, $('viewerTeamSelect').value, false, viewerScope());
        });
        $$('[data-viewer-scope]').forEach(button => button.addEventListener('click', () => {
          if (!isViewer()) return;
          const scope = button.dataset.viewerScope === 'mine' ? 'mine' : 'team';
          if (viewerScope() === scope) return;
          session.viewScope = scope;
          persistViewerScope(scope);
          syncViewerScopeButtons();
          applyRoleVisibility();
          renderAll();
          navigate('calendar');
        }));
        $('adminTeamSelect').addEventListener('change', e => {
          if (!isAdmin() || !getTeam(e.target.value)) return;
          session.teamId = e.target.value;
          saveSession();
          applyRoleVisibility();
          renderAll();
          navigate('calendar');
          toast('Núcleo alterado', `Agora você está administrando ${getTeam(session.teamId)?.name || 'o núcleo selecionado'}.`, 'success');
        });
        $$('.nav-btn[data-page]').forEach(btn => btn.addEventListener('click',()=>navigate(btn.dataset.page)));
        $('mobileMenuBtn').addEventListener('click',openSidebar);
        $('sidebarOverlay').addEventListener('click',closeSidebar);

        $('prevMonthBtn').addEventListener('click',()=>changeMonth(-1));
        $('nextMonthBtn').addEventListener('click',()=>changeMonth(1));
        $('matrixPrevBtn').addEventListener('click',()=>changeMonth(-1));
        $('matrixNextBtn').addEventListener('click',()=>changeMonth(1));
        $('todayBtn').addEventListener('click',()=>{viewDate=startOfMonth(new Date());renderCalendar();renderMatrix();});
        $('monthTitleBtn').addEventListener('click',()=>{ try{$('monthPicker').showPicker();}catch{$('monthPicker').click();} });
        $('monthPicker').addEventListener('change',e=>{ if(!e.target.value)return; const [y,m]=e.target.value.split('-').map(Number); viewDate=new Date(y,m-1,1);renderCalendar();renderMatrix(); });
        $('calendarSearch').addEventListener('input',renderCalendar);
        $('matrixSearch').addEventListener('input',renderMatrix);
        $('showAbsencesToggle').addEventListener('change',renderCalendar);
        $('printCalendarBtn').addEventListener('click',()=>window.print());
        $('printMatrixBtn').addEventListener('click',()=>window.print());
        $('openBulkBtn').addEventListener('click',openBulkModal);
        $('openBulkFromMatrixBtn').addEventListener('click',openBulkModal);

        $('calendarGrid').addEventListener('click',e=>{
          const assignmentBtn = e.target.closest('[data-assignment-date][data-assignment-employee]');
          if (assignmentBtn) { e.stopPropagation(); openAssignmentModal(assignmentBtn.dataset.assignmentDate,assignmentBtn.dataset.assignmentEmployee); return; }
          const openDayBtn = e.target.closest('[data-open-day]');
          if (openDayBtn) { e.stopPropagation(); openDayModal(openDayBtn.dataset.openDay); return; }
          const cell = e.target.closest('.day-cell[data-date]');
          if (!cell) return;
          openDayModal(cell.dataset.date);
        });
        $('matrixTable').addEventListener('click',e=>{
          const btn=e.target.closest('[data-assignment-date][data-assignment-employee]'); if(btn) openAssignmentModal(btn.dataset.assignmentDate,btn.dataset.assignmentEmployee);
        });

        $('dayEmployeeList').addEventListener('change',e=>{
          if (!e.target.classList.contains('day-enable')) return;
          const row=e.target.closest('[data-day-row]'); const enabled=e.target.checked; row.classList.toggle('off-row',!enabled); row.querySelectorAll('select,input:not(.day-enable)').forEach(el=>el.disabled=!enabled);
          row.querySelectorAll('select').forEach(syncSmartSelect);
        });
        $('saveDayBtn').addEventListener('click',saveDay);
        $('assignmentModalFoot').addEventListener('click',e=>{
          if(e.target.closest('#saveAssignmentBtn')) saveAssignment();
          if(e.target.closest('#deleteAssignmentBtn')) deleteAssignment();
        });
        $('applyBulkBtn').addEventListener('click',applyBulk);
        $('bulkStatus').addEventListener('change',()=>{
          const status=$('bulkStatus').value; const disable=['off','vacation','bank'].includes(status); $('bulkShift').disabled=disable; if(disable)$('bulkShift').value=''; else if(!$('bulkShift').value)$('bulkShift').value=state.settings.defaultShift||'';
        });

        $('addEmployeeBtn').addEventListener('click',()=>openEmployeeModal());
        $('employeeSearch').addEventListener('input',renderEmployees);
        $('employeeGrid').addEventListener('click',e=>{
          const edit=e.target.closest('[data-edit-employee]'); if(edit){openEmployeeModal(edit.dataset.editEmployee);return;}
          const del=e.target.closest('[data-delete-employee]'); if(del)deleteEmployee(del.dataset.deleteEmployee);
        });
        $('chooseEmployeePhotoBtn').addEventListener('click',()=>$('employeePhotoInput').click());
        $('employeePhotoInput').addEventListener('change',async e=>{
          const file=e.target.files?.[0]; if(!file)return;
          try{employeePhotoDraft=await resizeImage(file,360,.82);$('employeePhotoPreview').src=employeePhotoDraft;}catch(error){toast('Imagem inválida',error.message,'error');}
          e.target.value='';
        });
        $('removeEmployeePhotoBtn').addEventListener('click',()=>{employeePhotoDraft=null;$('employeePhotoPreview').src=avatarData($('employeeName').value||'Novo Colaborador','#0b6be7');});
        $('employeeName').addEventListener('input',()=>{if(!employeePhotoDraft)$('employeePhotoPreview').src=avatarData($('employeeName').value||'Novo Colaborador','#0b6be7');});
        $('saveEmployeeBtn').addEventListener('click',saveEmployee);

        $('saveSettingsBtn').addEventListener('click',saveSettings);
        $('chooseLogoBtn').addEventListener('click',()=>$('logoFileInput').click());
        $('logoFileInput').addEventListener('change',async e=>{
          const file=e.target.files?.[0];if(!file)return;
          try{state.settings.logo=await resizeImage(file,500,.9);saveState();renderSettings();applyBranding();toast('Logo atualizado','A nova marca já aparece no menu.','success');}catch(error){toast('Imagem inválida',error.message,'error');}
          e.target.value='';
        });
        $('removeLogoBtn').addEventListener('click',()=>{state.settings.logo=null;saveState();renderSettings();applyBranding();});
        $('settingWorkRegime').addEventListener('change',applyWorkRegimePreset);
        $('exportJsonBtn').addEventListener('click',exportJSON);
        $('importJsonBtn').addEventListener('click',()=>$('importJsonInput').click());
        $('importJsonInput').addEventListener('change',e=>{const file=e.target.files?.[0];if(file)importJSONFile(file);e.target.value='';});
        $('exportCsvBtn').addEventListener('click',exportCSV);
        $('resetDemoBtn').addEventListener('click',resetDemo);

        $$('[data-close-modal]').forEach(btn=>btn.addEventListener('click',()=>closeModal(btn.dataset.closeModal)));
        $$('.modal-backdrop').forEach(backdrop=>backdrop.addEventListener('mousedown',e=>{if(e.target===backdrop)closeModal(backdrop.id);}));
        document.addEventListener('click',()=>closeSmartSelects());
        document.addEventListener('keydown',e=>{if(e.key==='Escape'){const open=$$('.modal-backdrop.open').pop();if(open)closeModal(open.id);else closeSidebar();}});
      }

      function changeMonth(amount) { viewDate=addMonths(viewDate,amount);renderCalendar();renderMatrix(); }

      initialize();
    })();

