// --- VARIABLES GLOBALES DEL SISTEMA COMANDO C3 ---
window.API_BASE_URL = '/api';
window.GOOGLE_APP_SCRIPT_URL = ''; // la hoja solo la consulta el servidor, que tiene la clave

window.dataGlobalPersonal = [];
window.mapMarkers = {}; 
window.coverageCircles = {}; 
window.mapBounds = [];
window.mapaLeaflet = null;

window.chartSede = null;
window.chartCargo = null;

// --- UTILIDADES CANÓNICAS DE CONTROL DE FLUJO Y RENDIMIENTO UI (DEBOUNCE & THROTTLE) ---
window.debounce = function(fn, delay = 250) {
    let timer = null;
    let lastArgs = null;
    let lastThis = null;

    function debounced(...args) {
        lastArgs = args;
        lastThis = this;
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
            timer = null;
            fn.apply(lastThis, lastArgs);
        }, delay);
    }

    debounced.cancel = function() {
        if (timer) {
            clearTimeout(timer);
            timer = null;
        }
    };

    debounced.flush = function() {
        if (timer) {
            clearTimeout(timer);
            timer = null;
            fn.apply(lastThis, lastArgs);
        }
    };

    return debounced;
};

window.throttle = function(fn, limit = 150) {
    let inThrottle = false;
    let lastArgs = null;
    let lastThis = null;

    return function throttled(...args) {
        if (!inThrottle) {
            fn.apply(this, args);
            inThrottle = true;
            setTimeout(() => {
                inThrottle = false;
                if (lastArgs) {
                    fn.apply(lastThis, lastArgs);
                    lastArgs = null;
                    lastThis = null;
                }
            }, limit);
        } else {
            lastArgs = args;
            lastThis = this;
        }
    };
};

// --- MOTOR GLOBAL DE PREFERENCIAS DE USUARIO, ESTILO UI, COLOR E IDIOMA UNIVERSAL ---
(function() {
    const DEFAULTS = {
        theme: 'light',
        accentColor: '#2563eb',
        uiStyle: 'rounded',          // 'rounded' | 'soft' | 'crisp'
        textSize: 'normal',          // 'small' | 'normal' | 'large' | 'xl'
        tableDensity: 'standard',    // 'compact' | 'standard' | 'spacious'
        reduceMotion: 'false',       // 'true' | 'false'
        highContrast: 'false',       // 'true' | 'false'
        language: 'es',              // 'es' | 'en' | 'pt'
        currency: 'PEN',             // 'PEN' | 'USD'
        numberFormat: 'full',        // 'full' | 'compact'
        notifCriticalBudget: 'true', // 'true' | 'false'
        notifSigaSync: 'true',       // 'true' | 'false'
        notifSound: 'true',          // 'true' | 'false'
        inactivityTimeout: '30',     // '15' | '30' | '60' | 'never'
        cfg_sync_interval: '30',
        cfg_audit_mode: 'true',
        cfg_umbral_subejecucion: '75',
        cfg_limite_uit: '8',
        cfg_anio_default: '2026'
    };

    // Diccionario Completo Español -> Inglés (EN) y Portugués (PT)
    const EXACT_TRANSLATIONS = {
        // Navegación y Cabecera
        'Gestión Municipal': { en: 'Municipal Management', pt: 'Gestão Municipal' },
        'Presupuesto & Finanzas': { en: 'Budget & Finance', pt: 'Orçamento & Finanças' },
        'Mando Central': { en: 'Command Center', pt: 'Comando Central' },
        'Dotación & Áreas': { en: 'Staffing & Units', pt: 'Efetivo & Áreas' },
        'Sedes Municipales': { en: 'Municipal Sites', pt: 'Sedes Municipais' },
        'Personal & Locadores': { en: 'Staff & Contractors', pt: 'Pessoal & Prestadores' },
        'Logística & OC/OS': { en: 'Logistics & PO/SO', pt: 'Logística & OC/OS' },
        'Padrón Proveedores': { en: 'Vendor Registry', pt: 'Cadastro Fornecedores' },
        'Patrimonio & Activos': { en: 'Assets & Property', pt: 'Patrimônio & Ativos' },
        'Presupuesto & Gastos': { en: 'Budget & Expenses', pt: 'Orçamento & Despesas' },
        'Cuadro Necesidades': { en: 'Multi-Year Needs', pt: 'Quadro Necessidades' },
        'Presupuesto por Áreas': { en: 'Budget by Department', pt: 'Orçamento por Áreas' },
        'Trazabilidad del Gasto': { en: 'Expenditure Traceability', pt: 'Rastreabilidade SIAF' },
        'Tesorería & Caja (TUPA)': { en: 'Treasury & Cash (TUPA)', pt: 'Tesouraria & Caixa (TUPA)' },
        'Licitaciones & OSCE': { en: 'Tenders & OSCE', pt: 'Licitações & OSCE' },
        'Auditoría & Logs': { en: 'Audit & Logs', pt: 'Auditoria & Logs' },
        'Base de Personal': { en: 'Personnel Database', pt: 'Base de Pessoal' },
        'Voz C3': { en: 'Voice C3', pt: 'Voz C3' },
        'Administrador': { en: 'Administrator', pt: 'Administrador' },
        'Mi Cuenta': { en: 'My Account', pt: 'Minha Conta' },
        'Editar Dashboard': { en: 'Edit Dashboard', pt: 'Editar Painel' },
        'Modo Claro': { en: 'Light Mode', pt: 'Modo Claro' },
        'Modo Oscuro': { en: 'Dark Mode', pt: 'Modo Escuro' },
        'Pantalla Completa': { en: 'Full Screen', pt: 'Tela Cheia' },
        'Salir Pantalla Completa': { en: 'Exit Full Screen', pt: 'Sair da Tela Cheia' },
        'Cerrar Sesión': { en: 'Sign Out', pt: 'Encerrar Sessão' },

        // Hero & Banner Principal (Transparencia Fiscal)
        'Padrón Operativo Centralizado 2026': { en: 'Centralized Operational Registry 2026', pt: 'Cadastro Operacional Centralizado 2026' },
        'Control Presupuestal &': { en: 'Budgetary Control &', pt: 'Controle Orçamentário &' },
        'Control Presupuestal & Gestión Municipal': { en: 'Budgetary Control & Municipal Management', pt: 'Controle Orçamentário & Gestão Municipal' },
        'Supervisión integral de fondos públicos, ejecución del gasto, egresos operativos y personal municipal.': {
            en: 'Comprehensive supervision of public funds, expenditure execution, operational expenses and municipal staff.',
            pt: 'Supervisão integral de fundos públicos, execução de despesas, gastos operacionais e pessoal municipal.'
        },
        'Transparencia Fiscal · Monitoreo Presupuestal 2026': {
            en: 'Fiscal Transparency · Budgetary Monitoring 2026',
            pt: 'Transparência Fiscal · Monitoramento Orçamentário 2026'
        },
        'TRANSPARENCIA FISCAL · MONITOREO PRESUPUESTAL 2026': {
            en: 'FISCAL TRANSPARENCY · BUDGETARY MONITORING 2026',
            pt: 'TRANSPARÊNCIA FISCAL · MONITORAMENTO ORÇAMENTÁRIO 2026'
        },
        'Control de ejecución presupuestaria y asignación eficiente de recursos municipales': {
            en: 'Budget execution control and efficient allocation of municipal resources',
            pt: 'Controle de execução orçamentária e alocação eficiente de recursos municipais'
        },
        'Supervisión continua de partidas de gasto, balance de caja y personal activo en todas las gerencias y sedes distritales.': {
            en: 'Continuous supervision of expenditure items, cash balance and active personnel across all departments and district sites.',
            pt: 'Supervisão contínua de rubricas de despesas, saldo de caixa e pessoal ativo em todas as gerências e sedes distritais.'
        },
        'Disponibilidad': { en: 'Availability', pt: 'Disponibilidade' },

        // KPIs Principales
        'Personal en Servicio': { en: 'Active Personnel', pt: 'Pessoal em Serviço' },
        'Padrón Activo': { en: 'Active Roster', pt: 'Cadastro Ativo' },
        'Sedes Operativas': { en: 'Operational Sites', pt: 'Sedes Operacionais' },
        'Bases Mapeadas': { en: 'Mapped Bases', pt: 'Bases Mapeadas' },
        'Áreas & Unidades': { en: 'Departments & Units', pt: 'Áreas & Unidades' },
        'Divisiones Orgánicas': { en: 'Organic Divisions', pt: 'Divisões Orgânicas' },
        'Cargos Funcionales': { en: 'Functional Roles', pt: 'Cargos Funcionais' },
        'Funciones Registradas': { en: 'Registered Roles', pt: 'Funções Registradas' },

        // Títulos y Etiquetas de Diagramas / Gráficos
        'Distribución por Área': { en: 'Distribution by Department', pt: 'Distribuição por Área' },
        'Personal por Área': { en: 'Personnel by Department', pt: 'Pessoal por Área' },
        'Recuento de Personal por Sede Operativa': { en: 'Personnel Headcount by Operational Site', pt: 'Contagem de Pessoal por Sede Operacional' },
        'Recuento de Personal por Área Orgánica': { en: 'Personnel Headcount by Organic Unit', pt: 'Contagem de Pessoal por Área Orgânica' },
        'Recuento de Personal': { en: 'Personnel Headcount', pt: 'Contagem de Pessoal' },
        'por Sede Operativa': { en: 'by Operational Site', pt: 'por Sede Operacional' },
        'por Área Orgánica': { en: 'by Organic Department', pt: 'por Área Orgânica' },
        'PERSONAL': { en: 'STAFF', pt: 'PESSOAL' },
        'Capacidad Ocupada por Sede': { en: 'Occupied Capacity by Site', pt: 'Capacidade Ocupada por Sede' },
        'Actividad Reciente': { en: 'Recent Activity', pt: 'Atividade Recente' },
        'Datos sincronizados desde el Servidor Central': { en: 'Data synchronized from Central Server', pt: 'Dados sincronizados do Servidor Central' },
        'Principales Cargos en Servicio (Top 10)': { en: 'Top 10 Active Functional Roles', pt: 'Principais Cargos em Serviço (Top 10)' },
        'Distribución de Cargos (Top 10)': { en: 'Role Distribution (Top 10)', pt: 'Distribuição de Cargos (Top 10)' },
        'Analíticas de Dotación &': { en: 'Staffing Analytics &', pt: 'Analíticas de Efetivo &' },
        'Especialidades': { en: 'Specialties', pt: 'Especialidades' },
        'Jerarquía de cargos, concentración de personal y matriz de cobertura institucional.': {
            en: 'Role hierarchy, personnel concentration and institutional coverage matrix.',
            pt: 'Hierarquia de cargos, concentração de pessoal e matriz de cobertura institucional.'
        },
        'Matriz de Densidad Operativa (Sede vs. Área)': { en: 'Operational Density Matrix (Site vs. Department)', pt: 'Matriz de Densidade Operacional (Sede vs. Área)' },
        'Escala de Dotación:': { en: 'Staffing Scale:', pt: 'Escala de Efetivo:' },
        '● Nula (0)': { en: '● None (0)', pt: '● Nula (0)' },
        '● Baja (1-3)': { en: '● Low (1-3)', pt: '● Baixa (1-3)' },
        '● Media (4-8)': { en: '● Medium (4-8)', pt: '● Média (4-8)' },
        '● Alta (9-15)': { en: '● High (9-15)', pt: '● Alta (9-15)' },
        '● Muy Alta (16+)': { en: '● Very High (16+)', pt: '● Muito Alta (16+)' },
        'Haz clic en una celda para ver desglose': { en: 'Click a cell to view breakdown', pt: 'Clique em uma célula para ver detalhes' },

        // Nombres de Sedes en Diagramas
        'PALACIO MUNICIPAL': { en: 'MUNICIPAL PALACE (HQ)', pt: 'PALÁCIO MUNICIPAL' },
        'BASE DE SEGURIDAD CIUDADANA Y SERENAZGO': { en: 'CITIZEN SECURITY & PATROL BASE', pt: 'BASE DE SEGURANÇA CIDADÃ' },
        'BASE DE FISCALIZACIÓN Y CONTROL': { en: 'INSPECTION & CONTROL BASE', pt: 'BASE DE FISCALIZAÇÃO E CONTROLE' },
        'MAESTRANZA Y SERVICIOS PÚBLICOS': { en: 'PUBLIC SERVICES & DEPOT', pt: 'OFICINAS E SERVIÇOS PÚBLICOS' },
        'CASA DE LA CULTURA': { en: 'HOUSE OF CULTURE', pt: 'CASA DA CULTURA' },
        'SEDE VILLA SEÑOR DE LOS MILAGROS': { en: 'VILLA SEÑOR DE LOS MILAGROS SITE', pt: 'SEDE VILLA SEÑOR DE LOS MILAGROS' },

        // Nombres de Áreas y Gerencias en Diagramas
        'GERENCIA MUNICIPAL': { en: 'MUNICIPAL MANAGEMENT', pt: 'GERÊNCIA MUNICIPAL' },
        'CONCEJO MUNICIPAL': { en: 'MUNICIPAL COUNCIL', pt: 'CONSELHO MUNICIPAL' },
        'ALCALDÍA': { en: 'MAYOR’S OFFICE', pt: 'GABINETE DO PREFEITO' },
        'ÓRGANO DE CONTROL INSTITUCIONAL': { en: 'INSTITUTIONAL CONTROL OFFICE (OCI)', pt: 'ÓRGÃO DE CONTROLE INSTITUCIONAL' },
        'PROCURADURÍA PÚBLICA MUNICIPAL': { en: 'MUNICIPAL ATTORNEY OFFICE', pt: 'PROCURADORIA PÚBLICA MUNICIPAL' },
        'SECRETARÍA GENERAL': { en: 'GENERAL SECRETARIAT', pt: 'SECRETARIA GERAL' },
        'UNIDAD DE GESTIÓN DOCUMENTARIA Y ATENCIÓN AL CIUDADANO': { en: 'DOCUMENT MANAGEMENT & CITIZEN DESK', pt: 'GESTÃO DOCUMENTAL E ATENDIMENTO' },
        'OFICINA DE IMAGEN INSTITUCIONAL': { en: 'INSTITUTIONAL IMAGE OFFICE', pt: 'DEPARTAMENTO DE IMAGEM INSTITUCIONAL' },
        'OFICINA DE ASESORÍA JURÍDICA': { en: 'LEGAL ADVISORY OFFICE', pt: 'ASSESSORIA JURÍDICA' },
        'OFICINA DE PLANEAMIENTO Y PRESUPUESTO': { en: 'PLANNING & BUDGET OFFICE', pt: 'PLANEJAMENTO E ORÇAMENTO' },
        'UNIDAD DE PLANEAMIENTO Y PROGRAMACIÓN MULTIANUAL': { en: 'MULTI-YEAR PLANNING UNIT', pt: 'UNIDADE DE PLANEJAMENTO MULTIANUAL' },
        'OFICINA DE ADMINISTRACIÓN Y FINANZAS': { en: 'ADMINISTRATION & FINANCE OFFICE', pt: 'ADMINISTRAÇÃO E FINANÇAS' },
        'UNIDAD DE LOGÍSTICA Y CONTROL PATRIMONIAL': { en: 'LOGISTICS & ASSET CONTROL UNIT', pt: 'LOGÍSTICA E CONTROLE PATRIMONIAL' },
        'UNIDAD DE RECURSOS HUMANOS': { en: 'HUMAN RESOURCES UNIT', pt: 'UNIDADE DE RECURSOS HUMANOS' },
        'UNIDAD DE CONTABILIDAD': { en: 'ACCOUNTING UNIT', pt: 'UNIDADE DE CONTABILIDADE' },
        'UNIDAD DE TESORERÍA': { en: 'TREASURY UNIT', pt: 'UNIDADE DE TESOURARIA' },
        'UNIDAD DE TECNOLOGÍA DE LA INFORMACIÓN': { en: 'INFORMATION TECHNOLOGY UNIT', pt: 'TECNOLOGIA DA INFORMAÇÃO' },
        'GERENCIA DE RENTAS': { en: 'REVENUE & TAX DEPARTMENT', pt: 'GERÊNCIA DE RENDAS' },
        'SUBGERENCIA DE REGISTRO, RECAUDACIÓN Y EJECUCIÓN COACTIVA': { en: 'REGISTRATION & TAX COLLECTION UNIT', pt: 'ARRECADAÇÃO E EXECUÇÃO FISCAL' },
        'SUBGERENCIA DE FISCALIZACIÓN TRIBUTARIA': { en: 'TAX AUDIT SUB-DEPARTMENT', pt: 'FISCALIZAÇÃO TRIBUTÁRIA' },
        'SUBGERENCIA DE DESARROLLO ECONÓMICO': { en: 'ECONOMIC DEVELOPMENT UNIT', pt: 'DESENVOLVIMENTO ECONÔMICO' },
        'GERENCIA DE DESARROLLO URBANO': { en: 'URBAN DEVELOPMENT DEPARTMENT', pt: 'DESENVOLVIMENTO URBANO' },
        'SUBGERENCIA DE OBRAS Y CATASTRO': { en: 'PUBLIC WORKS & CADASTRE UNIT', pt: 'OBRAS E CADASTRO' },
        'SUBGERENCIA DE GESTIÓN DEL RIESGO DE DESASTRES': { en: 'DISASTER RISK MANAGEMENT UNIT', pt: 'GESTÃO DE RISCO DE DESASTRES' },
        'GERENCIA DE DESARROLLO AMBIENTAL': { en: 'ENVIRONMENTAL MANAGEMENT DEPT', pt: 'DESENVOLVIMENTO AMBIENTAL' },
        'SUBGERENCIA DE LIMPIEZA PÚBLICA Y ÁREAS VERDES': { en: 'PUBLIC CLEANING & GREEN AREAS', pt: 'LIMPEZA PÚBLICA E ÁREAS VERDES' },
        'SUBGERENCIA DE SANIDAD Y GESTIÓN AMBIENTAL': { en: 'HEALTH & ENVIRONMENTAL UNIT', pt: 'SAÚDE E GESTÃO AMBIENTAL' },
        'GERENCIA DE SEGURIDAD CIUDADANA': { en: 'CITIZEN SECURITY DEPARTMENT', pt: 'SEGURANÇA CIDADÃ' },
        'SUBGERENCIA DE SERENAZGO': { en: 'MUNICIPAL PATROL (SERENAZGO)', pt: 'SUBGERÊNCIA DE GUARDA MUNICIPAL' },
        'SUBGERENCIA DE TRANSPORTE': { en: 'TRANSPORT & TRAFFIC UNIT', pt: 'SUBGERÊNCIA DE TRANSPORTE' },
        'SUBGERENCIA DE FISCALIZACIÓN Y SANCIONES ADMINISTRATIVAS': { en: 'INSPECTION & ADMINISTRATIVE SANCTIONS', pt: 'FISCALIZAÇÃO E SANÇÕES' },
        'GERENCIA DE DESARROLLO HUMANO': { en: 'HUMAN DEVELOPMENT DEPARTMENT', pt: 'DESENVOLVIMENTO HUMANO' },
        'SUBGERENCIA DE PARTICIPACIÓN VECINAL Y PROGRAMAS SOCIALES': { en: 'NEIGHBORHOOD & SOCIAL PROGRAMS', pt: 'PARTICIPAÇÃO E PROGRAMAS SOCIAIS' },
        'SUBGERENCIA DE SALUD Y PROGRAMAS ALIMENTARIOS': { en: 'HEALTH & FOOD PROGRAMS UNIT', pt: 'SAÚDE E PROGRAMAS ALIMENTARES' },
        'SUBGERENCIA DE EDUCACIÓN, CULTURA, DEPORTE Y JUVENTUD': { en: 'EDUCATION, CULTURE, SPORTS & YOUTH', pt: 'EDUCAÇÃO, CULTURA E ESPORTE' },

        // Mi Cuenta & Preferencias (profile.html)
        'Mi Cuenta & Preferencias': { en: 'My Account & Preferences', pt: 'Minha Conta & Preferências' },
        'Volver al Dashboard': { en: 'Back to Dashboard', pt: 'Voltar ao Painel' },
        'Ir al Mando Central': { en: 'Go to Command Center', pt: 'Ir ao Comando Central' },
        '1. Mi Perfil & Seguridad': { en: '1. My Profile & Security', pt: '1. Meu Perfil & Segurança' },
        '2. Apariencia & Estilo UI': { en: '2. Appearance & UI Style', pt: '2. Aparência & Estilo UI' },
        '3. Idioma & Alertas': { en: '3. Language & Alerts', pt: '3. Idioma & Alertas' },
        '3. Idioma, Formato & Alertas': { en: '3. Language, Format & Alerts', pt: '3. Idioma, Formato & Alertas' },
        '4. Sistema, OCI & Respaldo': { en: '4. System, OCI & Backup', pt: '4. Sistema, OCI & Backup' },
        'Preferencias Activas': { en: 'Active Preferences', pt: 'Preferências Ativas' },
        'Sincronizado en tiempo real': { en: 'Synchronized in real time', pt: 'Sincronizado em tempo real' },
        'Mi Cuenta &': { en: 'My Account &', pt: 'Minha Conta &' },
        'Preferencias del Sistema': { en: 'System Preferences', pt: 'Preferências do Sistema' },
        'Gestiona tu identidad operativa, personaliza la apariencia visual (UI Style, Text Size, Theme Color), idioma, alertas y control presupuestal OCI.': {
            en: 'Manage your operational identity, customize visual appearance (UI Style, Text Size, Theme Color), language, alerts and OCI budget control.',
            pt: 'Gerencie sua identidade operacional, personalize a aparência visual (UI Style, Text Size, Theme Color), idioma, alertas e controle OCI.'
        },
        'Insignia de Perfil': { en: 'Profile Badge', pt: 'Insígnia de Perfil' },
        'Estado del Padrón': { en: 'Registry Status', pt: 'Status do Cadastro' },
        'Base de Datos Vinculada': { en: 'Database Linked', pt: 'Banco de Dados Vinculado' },
        'Personal Supervisado': { en: 'Supervised Personnel', pt: 'Pessoal Supervisionado' },
        'Última Sincronización': { en: 'Last Synchronization', pt: 'Última Sincronização' },
        'Sincronizado hoy · Servidor Central': { en: 'Synced today · Central Server', pt: 'Sincronizado hoje · Servidor Central' },
        'Datos del Operador & Asignación Institucional': { en: 'Operator Data & Institutional Assignment', pt: 'Dados do Operador & Atribuição Institucional' },
        'Nombre Visible en Cabecera': { en: 'Header Display Name', pt: 'Nome Visível no Cabeçalho' },
        'Cargo / Rol Operativo': { en: 'Operational Role / Title', pt: 'Cargo / Função Operacional' },
        'Correo Institucional': { en: 'Institutional Email', pt: 'E-mail Institucional' },
        'Jurisdicción / Rango': { en: 'Jurisdiction / Rank', pt: 'Jurisdição / Nível' },
        'Sede Principal de Monitoreo': { en: 'Main Monitoring Site', pt: 'Sede Principal de Monitoramento' },
        'Módulos Habilitados': { en: 'Enabled Modules', pt: 'Módulos Habilitados' },
        'Guardar Datos de Perfil': { en: 'Save Profile Data', pt: 'Salvar Dados do Perfil' },
        'Seguridad de Sesión & Acceso': { en: 'Session Security & Access', pt: 'Segurança de Sessão & Acesso' },
        'Bloqueo Automático por Inactividad': { en: 'Auto-Lock on Inactivity', pt: 'Bloqueio Automático por Inatividade' },
        'Cierra la sesión automáticamente si no se detecta actividad en el panel.': {
            en: 'Automatically logs out if no activity is detected on the dashboard.',
            pt: 'Encerra a sessão automaticamente se nenhuma atividade for detectada.'
        },
        'Cerrar Sesión Activa': { en: 'Close Active Session', pt: 'Encerrar Sessão Ativa' },
        'Finaliza la sesión actual de forma segura en este navegador.': {
            en: 'Safely ends the current session in this browser.',
            pt: 'Finaliza a sessão atual com segurança neste navegador.'
        },
        'Actividad de Cuenta': { en: 'Account Activity', pt: 'Atividade da Conta' },
        'Seleccionar Período': { en: 'Select For', pt: 'Selecionar Período' },
        'Hoy': { en: 'Today', pt: 'Hoje' },
        'Esta Semana': { en: 'This Week', pt: 'Esta Semana' },
        'Últimos 7 días': { en: 'Last 7 days', pt: 'Últimos 7 dias' },
        'Este Mes': { en: 'This Month', pt: 'Este Mês' },
        'Últimos 30 días': { en: 'Last 30 days', pt: 'Últimos 30 dias' },
        'Mes Anterior': { en: 'Last Month', pt: 'Mês Anterior' },
        'Últimos 3 Meses': { en: 'Last 3 Month', pt: 'Últimos 3 Meses' },
        'Últimos 6 Meses': { en: 'Last 6 Month', pt: 'Últimos 6 Meses' },
        'Cancelar': { en: 'Cancel', pt: 'Cancelar' },
        'Aplicar': { en: 'Apply', pt: 'Aplicar' },
        'Tema & Color de Énfasis (Theme Color)': { en: 'Theme & Accent Color (Theme Color)', pt: 'Tema & Cor de Destaque (Theme Color)' },
        'Modo Claro (Superficies Cerámicas)': { en: 'Light Mode (Ceramic Surfaces)', pt: 'Modo Claro (Superfícies Cerâmicas)' },
        'Alterna entre el tema claro de alto contraste y el modo oscuro nocturno.': {
            en: 'Toggles between the high-contrast light theme and night dark mode.',
            pt: 'Alterna entre o tema claro de alto contraste e o modo escuro noturno.'
        },
        'Color de Énfasis (Theme Color)': { en: 'System Accent Color (Theme Color)', pt: 'Cor de Destaque (Theme Color)' },
        'Tono institucional para botones, indicadores, pestañas y gráficas.': {
            en: 'Institutional tone for buttons, indicators, tabs, banners and charts.',
            pt: 'Tom institucional para botões, indicadores, abas, banners e gráficos.'
        },
        'Estilo de Interfaz (UI Style)': { en: 'Interface Style (UI Style)', pt: 'Estilo de Interface (UI Style)' },
        'Geometría de Bordes y Tarjetas': { en: 'Border & Card Geometry', pt: 'Geometria de Bordas e Cartões' },
        'Selecciona la curvatura de los contenedores, botones, tablas y cuadros de diálogo en todo el sistema:': {
            en: 'Select the corner curvature of containers, buttons, tables, banners and charts across the system:',
            pt: 'Selecione a curvatura dos contêineres, botões, tabelas, banners e gráficos em todo o sistema:'
        },
        'Bordes amplios (22px) y botones píldora': { en: 'Generous curves (22px) & pill buttons', pt: 'Bordas amplas (22px) e botões pílula' },
        'Curva moderada (12px) y sombras suaves': { en: 'Moderate curves (12px) & soft shadows', pt: 'Curva moderada (12px) e sombras suaves' },
        'Corte técnico recto (3px) de alta precisión': { en: 'Sharp technical cut (3px) high precision', pt: 'Corte técnico reto (3px) de alta precisão' },
        'Tamaño de Texto (Text Size) & Densidad': { en: 'Text Size & Table Density', pt: 'Tamanho do Texto (Text Size) & Densidade' },
        'Tamaño de Texto Global (Text Size)': { en: 'Global Text Size', pt: 'Tamanho Global do Texto (Text Size)' },
        'Ajusta la escala tipográfica de métricas, menús y listados.': {
            en: 'Adjusts the typographic scale of metrics, menus and listings.',
            pt: 'Ajusta a escala tipográfica de métricas, menus e listagens.'
        },
        'Pequeño': { en: 'Small', pt: 'Pequeno' },
        'Normal': { en: 'Normal', pt: 'Normal' },
        'Grande': { en: 'Large', pt: 'Grande' },
        'Densidad de Tablas y Filas': { en: 'Table & Row Density', pt: 'Densidade de Tabelas e Linhas' },
        'Define el espaciado vertical en tablas de personal, logística y SIAF.': {
            en: 'Defines vertical spacing in personnel, logistics and SIAF tables.',
            pt: 'Define o espaçamento vertical nas tabelas de pessoal, logística e SIAF.'
        },
        'Compacto': { en: 'Compact', pt: 'Compacto' },
        'Estándar': { en: 'Standard', pt: 'Padrão' },
        'Espacioso': { en: 'Spacious', pt: 'Espaçoso' },
        'Accesibilidad & Rendimiento Visual': { en: 'Accessibility & Visual Performance', pt: 'Acessibilidade & Desempenho Visual' },
        'Reducir Animaciones y Transiciones': { en: 'Reduce Animations & Transitions', pt: 'Reduzir Animações e Transições' },
        'Desactiva efectos de rebote y animaciones para respuesta instantánea.': {
            en: 'Disables bounce effects and animations for instant response.',
            pt: 'Desativa efeitos de transição e animações para resposta instantânea.'
        },
        'Alto Contraste en Tablas y Paneles': { en: 'High Contrast in Tables & Panels', pt: 'Alto Contraste em Tabelas e Painéis' },
        'Refuerza las líneas divisorias y bordes para lectura intensiva de datos.': {
            en: 'Reinforces dividing lines and borders for intensive data reading.',
            pt: 'Reforça as linhas divisórias e bordas para leitura intensiva de dados.'
        },
        'Idioma (Language) & Formato Monetario': { en: 'Language & Currency Format', pt: 'Idioma (Language) & Formato Monetário' },
        'Idioma de la Interfaz (Language)': { en: 'Interface Language', pt: 'Idioma da Interface (Language)' },
        'Idioma para los menús de navegación y controles principales.': {
            en: 'Language for all views, menus, banners and charts.',
            pt: 'Idioma para todas as telas, menus, banners e gráficos.'
        },
        'Moneda de Visualización': { en: 'Display Currency', pt: 'Moeda de Exibição' },
        'Unidad monetaria utilizada en reportes financieros y KPIs.': {
            en: 'Currency unit used in financial reports and KPIs.',
            pt: 'Unidade monetária usada em relatórios financeiros e KPIs.'
        },
        'Soles (S/.)': { en: 'Soles (S/.)', pt: 'Soles (S/.)' },
        'Dólares (US$)': { en: 'Dollars (US$)', pt: 'Dólares (US$)' },
        'Formato de Cifras Presupuestales': { en: 'Budgetary Number Format', pt: 'Formato de Cifras Orçamentárias' },
        'Completo': { en: 'Full', pt: 'Completo' },
        'Abreviado (M/K)': { en: 'Compact (M/K)', pt: 'Abreviado (M/K)' },
        'Centro de Alertas & Notificaciones': { en: 'Alerts & Notifications Center', pt: 'Central de Alertas & Notificações' },
        'Alertas de Presupuesto Crítico y Subejecución': { en: 'Critical Budget & Under-Execution Alerts', pt: 'Alertas de Orçamento Crítico e Subexecução' },
        'Avisos Flotantes de Sincronización SIGA': { en: 'Floating SIGA Sync Notifications', pt: 'Avisos Flutuantes de Sincronização SIGA' },
        'Sonidos Tácticos de Notificación': { en: 'Tactical Notification Sounds', pt: 'Sons Táticos de Notificação' },
        'Probar Alerta': { en: 'Test Alert', pt: 'Testar Alerta' }
    };

    // Reglas por fragmentos para traducir textos compuestos, cargos, unidades y etiquetas de diagramas
    const PATTERN_TRANSLATIONS = [
        { es: 'registros vinculados', en: 'linked records', pt: 'registros vinculados' },
        { es: 'Efectivos en Nómina', en: 'Active Staff on Payroll', pt: 'Efetivos na Folha' },
        { es: 'Se cargaron', en: 'Loaded', pt: 'Foram carregados' },
        { es: 'registros - Hace instantes', en: 'records - Just now', pt: 'registros - Agora mesmo' },
        { es: 'SUBGERENCIA DE ', en: 'SUB-DEPT OF ', pt: 'SUBGERÊNCIA DE ' },
        { es: 'GERENCIA DE ', en: 'DEPARTMENT OF ', pt: 'GERÊNCIA DE ' },
        { es: 'UNIDAD DE ', en: 'UNIT OF ', pt: 'UNIDADE DE ' },
        { es: 'OFICINA DE ', en: 'OFFICE OF ', pt: 'DEPARTAMENTO DE ' },
        { es: 'Recuento de Personal', en: 'Personnel Headcount', pt: 'Contagem de Pessoal' },
        { es: 'por Sede Operativa', en: 'by Operational Site', pt: 'por Sede Operacional' },
        { es: 'por Área Orgánica', en: 'by Organic Department', pt: 'por Área Orgânica' },
        { es: 'Distribución por ', en: 'Distribution by ', pt: 'Distribuição por ' },
        { es: 'Ejecución Presupuestal', en: 'Budget Execution', pt: 'Execução Orçamentária' },
        { es: 'Presupuesto Institucional', en: 'Institutional Budget', pt: 'Orçamento Institucional' },
        { es: 'Orden de Compra', en: 'Purchase Order', pt: 'Ordem de Compra' },
        { es: 'Orden de Servicio', en: 'Service Order', pt: 'Ordem de Serviço' },
        { es: 'Órdenes de Compra', en: 'Purchase Orders', pt: 'Ordens de Compra' },
        { es: 'Órdenes de Servicio', en: 'Service Orders', pt: 'Ordens de Serviço' },
        { es: 'Proveedores', en: 'Vendors', pt: 'Fornecedores' },
        { es: 'Locadores', en: 'Contractors', pt: 'Prestadores' },
        { es: 'Patrimonio', en: 'Assets', pt: 'Patrimônio' },
        { es: 'Tesorería', en: 'Treasury', pt: 'Tesouraria' },
        { es: 'Licitaciones', en: 'Tenders', pt: 'Licitações' },
        { es: 'Auditoría', en: 'Audit', pt: 'Auditoria' },
        { es: 'Colaboradores', en: 'Staff Members', pt: 'Colaboradores' },
        { es: 'Categorías', en: 'Categories', pt: 'Categorias' },
        { es: 'Participación', en: 'Share', pt: 'Participação' },
        { es: 'Cargos', en: 'Roles', pt: 'Cargos' },
        { es: 'Efectivos', en: 'Personnel', pt: 'Efetivos' },
        { es: 'Ocupación', en: 'Occupancy', pt: 'Ocupação' }
    ];

    // Mapa inverso para recuperar el español original desde traducciones previas
    const REVERSE_TO_ES = {};
    Object.keys(EXACT_TRANSLATIONS).forEach(esText => {
        const entry = EXACT_TRANSLATIONS[esText];
        if (entry.en) REVERSE_TO_ES[entry.en.trim()] = esText;
        if (entry.pt) REVERSE_TO_ES[entry.pt.trim()] = esText;
    });

    function translateText(rawStr, targetLang) {
        const lang = targetLang || getPref('language') || 'es';
        if (!rawStr || typeof rawStr !== 'string') return rawStr;
        const trimmed = rawStr.trim();
        if (!trimmed) return rawStr;

        // Normalizar primero al español base si venía en otro idioma
        const baseEs = REVERSE_TO_ES[trimmed] || trimmed;
        if (lang === 'es') {
            return rawStr.replace(trimmed, baseEs);
        }

        // 1. Coincidencia exacta
        if (EXACT_TRANSLATIONS[baseEs] && EXACT_TRANSLATIONS[baseEs][lang]) {
            return rawStr.replace(trimmed, EXACT_TRANSLATIONS[baseEs][lang]);
        }

        // 2. Coincidencia insensible a mayúsculas
        const upperKey = Object.keys(EXACT_TRANSLATIONS).find(k => k.toUpperCase() === baseEs.toUpperCase());
        if (upperKey && EXACT_TRANSLATIONS[upperKey][lang]) {
            const trans = EXACT_TRANSLATIONS[upperKey][lang];
            const finalTrans = (baseEs === baseEs.toUpperCase() && baseEs.length > 3) ? trans.toUpperCase() : trans;
            return rawStr.replace(trimmed, finalTrans);
        }

        // 3. Traducción por fragmentos / patrones
        let result = baseEs;
        PATTERN_TRANSLATIONS.forEach(pat => {
            if (result.includes(pat.es) && pat[lang]) {
                result = result.split(pat.es).join(pat[lang]);
            }
        });
        return rawStr.replace(trimmed, result);
    }

    const originalTextNodeMap = new WeakMap();

    function translateDOMTree(rootNode, lang) {
        if (!rootNode) return;
        const walker = document.createTreeWalker(rootNode, NodeFilter.SHOW_TEXT, {
            acceptNode(node) {
                const parent = node.parentElement;
                if (!parent) return NodeFilter.FILTER_REJECT;
                const tag = parent.tagName;
                if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'CODE' || tag === 'PRE') {
                    return NodeFilter.FILTER_REJECT;
                }
                if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
                return NodeFilter.FILTER_ACCEPT;
            }
        });

        const nodes = [];
        while (walker.nextNode()) nodes.push(walker.currentNode);

        nodes.forEach(node => {
            if (!originalTextNodeMap.has(node)) {
                originalTextNodeMap.set(node, node.nodeValue);
            }
            const orig = originalTextNodeMap.get(node);
            const nextVal = lang === 'es' ? orig : translateText(orig, lang);
            if (node.nodeValue !== nextVal) {
                node.nodeValue = nextVal;
            }
        });

        // Traducir placeholders y tooltips
        if (rootNode.querySelectorAll) {
            rootNode.querySelectorAll('[placeholder], [title], [data-tooltip]').forEach(el => {
                ['placeholder', 'title', 'data-tooltip'].forEach(attr => {
                    if (!el.hasAttribute(attr)) return;
                    const origAttr = `data-orig-${attr}`;
                    if (!el.hasAttribute(origAttr)) {
                        el.setAttribute(origAttr, el.getAttribute(attr));
                    }
                    const baseVal = el.getAttribute(origAttr);
                    const nextVal = lang === 'es' ? baseVal : translateText(baseVal, lang);
                    if (el.getAttribute(attr) !== nextVal) {
                        el.setAttribute(attr, nextVal);
                    }
                });
            });
        }
    }

    function translateAllActiveCharts(lang) {
        if (!window.Chart || !window.Chart.instances) return;
        Object.values(window.Chart.instances).forEach(chart => {
            if (!chart || !chart.data) return;
            try {
                // Guardar etiquetas originales en español
                if (!chart._origLabels && Array.isArray(chart.data.labels)) {
                    chart._origLabels = [...chart.data.labels];
                }
                if (chart._origLabels && Array.isArray(chart.data.labels)) {
                    chart.data.labels = chart._origLabels.map(lbl =>
                        lang === 'es' ? lbl : translateText(String(lbl || ''), lang)
                    );
                }

                if (Array.isArray(chart.data.datasets)) {
                    chart.data.datasets.forEach(ds => {
                        if (ds.label) {
                            if (!ds._origLabel) ds._origLabel = ds.label;
                            ds.label = lang === 'es' ? ds._origLabel : translateText(String(ds._origLabel), lang);
                        }
                    });
                }

                if (chart._centerDoughnutSubtitle) {
                    if (!chart._origCenterSub) chart._origCenterSub = chart._centerDoughnutSubtitle;
                    chart._centerDoughnutSubtitle = lang === 'es'
                        ? chart._origCenterSub
                        : translateText(String(chart._origCenterSub), lang);
                }

                // Sincronizar también el borderRadius de barras con uiStyle actual
                const curUiStyle = getPref('uiStyle');
                const barRad = curUiStyle === 'crisp' ? 0 : (curUiStyle === 'soft' ? 4 : 8);
                if (chart.config?.type === 'bar' && Array.isArray(chart.data.datasets)) {
                    chart.data.datasets.forEach(ds => {
                        ds.borderRadius = barRad;
                    });
                }

                chart.update('none');
            } catch (e) {}
        });
    }

    function getPref(key) {
        const val = localStorage.getItem(key);
        return val !== null ? val : DEFAULTS[key];
    }

    function setPref(key, value) {
        localStorage.setItem(key, String(value));
        applyAllPreferences();
        // Si cambia color o estilo UI y estamos en dashboard, re-renderizar gráficas activas
        if ((key === 'accentColor' || key === 'uiStyle' || key === 'language') && typeof window.renderizarDashboard === 'function') {
            try {
                const data = window.dataGlobalPersonal;
                if (data && data.length > 0 && document.getElementById('chart-area')) {
                    window.renderizarDashboard(data, { skipMapa: true });
                }
            } catch (e) {}
        }
        window.dispatchEvent(new CustomEvent('userPreferencesChanged', { detail: { key, value } }));
    }

    function playNotificationChime(type = 'info') {
        if (getPref('notifSound') === 'false') return;
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            const ctx = new AudioCtx();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);

            const now = ctx.currentTime;
            if (type === 'error' || type === 'warning') {
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(440, now);
                osc.frequency.setValueAtTime(349.23, now + 0.12);
                gain.gain.setValueAtTime(0.08, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
                osc.start(now);
                osc.stop(now + 0.32);
            } else {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(587.33, now);
                osc.frequency.setValueAtTime(880, now + 0.09);
                gain.gain.setValueAtTime(0.06, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
                osc.start(now);
                osc.stop(now + 0.28);
            }
        } catch (e) {}
    }

    function formatCurrencyPreference(amount) {
        const num = Number(amount) || 0;
        const curr = getPref('currency') || 'PEN';
        const fmt = getPref('numberFormat') || 'full';
        const rate = curr === 'USD' ? 0.27 : 1;
        const symbol = curr === 'USD' ? 'US$ ' : 'S/. ';
        const converted = num * rate;

        if (fmt === 'compact') {
            if (Math.abs(converted) >= 1e6) {
                return symbol + (converted / 1e6).toFixed(2) + 'M';
            }
            if (Math.abs(converted) >= 1e3) {
                return symbol + (converted / 1e3).toFixed(1) + 'K';
            }
        }
        return symbol + converted.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    function applyLanguage(lang) {
        document.documentElement.lang = lang || 'es';
        if (document.body) {
            translateDOMTree(document.body, lang);
            translateAllActiveCharts(lang);
        }
    }

    function applyAllPreferences() {
        const root = document.documentElement;
        const body = document.body;

        // 1. Tema Claro / Oscuro
        const savedTheme = localStorage.getItem('theme') || 'light';
        const isDark = savedTheme === 'dark';
        root.classList.toggle('dark-theme', isDark);
        root.classList.toggle('light-theme', !isDark);
        if (body) {
            body.classList.toggle('dark-theme', isDark);
            body.classList.toggle('light-theme', !isDark);
        }

        // 2. Color de Énfasis (Theme Color) — aplica también al cuadro de Transparencia Fiscal y Diagramas
        const savedAccent = getPref('accentColor');
        root.style.setProperty('--accent-blue', savedAccent);
        root.style.setProperty('--accent-blue-light', savedAccent);
        root.style.setProperty('--accent-blue-gradient', `linear-gradient(135deg, ${savedAccent}, ${savedAccent}dd)`);
        root.style.setProperty('--accent-blue-subtle', `${savedAccent}18`);
        root.style.setProperty('--accent-blue-border', `${savedAccent}45`);
        root.style.setProperty('--accent-blue-glow', `${savedAccent}50`);
        root.style.setProperty('--color-sienna-brown', savedAccent);
        root.style.setProperty('--color-blush-peach', `${savedAccent}18`);

        // 3. UI Style (rounded | soft | crisp)
        const uiStyle = getPref('uiStyle');
        root.setAttribute('data-ui-style', uiStyle);
        if (uiStyle === 'crisp') {
            root.style.setProperty('--radius-cards', '2px');
            root.style.setProperty('--radius-smallcards', '2px');
            root.style.setProperty('--radius-elevatedcards', '2px');
            root.style.setProperty('--radius-inputs', '2px');
            root.style.setProperty('--radius-buttons', '2px');
            root.style.setProperty('--radius-md', '2px');
            root.style.setProperty('--radius-sm', '2px');
            root.style.setProperty('--radius-lg', '2px');
        } else if (uiStyle === 'soft') {
            root.style.setProperty('--radius-cards', '12px');
            root.style.setProperty('--radius-smallcards', '8px');
            root.style.setProperty('--radius-elevatedcards', '12px');
            root.style.setProperty('--radius-inputs', '8px');
            root.style.setProperty('--radius-buttons', '8px');
            root.style.setProperty('--radius-md', '8px');
            root.style.setProperty('--radius-sm', '6px');
            root.style.setProperty('--radius-lg', '12px');
        } else {
            root.style.setProperty('--radius-cards', '22px');
            root.style.setProperty('--radius-smallcards', '16px');
            root.style.setProperty('--radius-elevatedcards', '20px');
            root.style.setProperty('--radius-inputs', '14px');
            root.style.setProperty('--radius-buttons', '9999px');
            root.style.setProperty('--radius-md', '14px');
            root.style.setProperty('--radius-sm', '10px');
            root.style.setProperty('--radius-lg', '22px');
        }

        if (window.Chart) {
            const barRad = uiStyle === 'crisp' ? 0 : (uiStyle === 'soft' ? 4 : 8);
            window.Chart.defaults.elements.bar.borderRadius = barRad;
        }

        // 4. Text Size (small | normal | large | xl)
        root.setAttribute('data-text-size', getPref('textSize'));

        // 5. Densidad de Tablas e Interfaz (compact | standard | spacious)
        root.setAttribute('data-density', getPref('tableDensity'));

        // 6. Accesibilidad: Reducir Animaciones y Alto Contraste
        root.setAttribute('data-reduce-motion', getPref('reduceMotion'));
        root.setAttribute('data-high-contrast', getPref('highContrast'));

        // 7. Idioma Universal (DOM + Diagramas)
        const lang = getPref('language');
        if (body) applyLanguage(lang);
    }

    // Temporizador de bloqueo automático por inactividad
    let inactivityTimer = null;
    function resetInactivityTimer() {
        if (inactivityTimer) clearTimeout(inactivityTimer);
        const mins = getPref('inactivityTimeout');
        if (!mins || mins === 'never') return;
        const ms = parseInt(mins, 10) * 60 * 1000;
        if (isNaN(ms) || ms <= 0) return;

        inactivityTimer = setTimeout(() => {
            if (sessionStorage.getItem('isLoggedIn') === 'true') {
                sessionStorage.removeItem('isLoggedIn');
                window.location.replace('login.html');
            }
        }, ms);
    }

    ['mousemove', 'keydown', 'click', 'touchstart'].forEach(evt => {
        window.addEventListener(evt, resetInactivityTimer, { passive: true });
    });

    if (!localStorage.getItem('theme')) {
        localStorage.setItem('theme', 'light');
    }
    applyAllPreferences();
    resetInactivityTimer();

    document.addEventListener('DOMContentLoaded', () => {
        applyAllPreferences();

        // Observador reactivo para traducir automáticamente cualquier tabla, modal o diagrama generado dinámicamente
        let mutTimer = null;
        const observer = new MutationObserver(() => {
            const currentLang = getPref('language');
            if (currentLang === 'es') return;
            if (mutTimer) clearTimeout(mutTimer);
            mutTimer = setTimeout(() => {
                translateDOMTree(document.body, currentLang);
                translateAllActiveCharts(currentLang);
            }, 80);
        });
        if (document.body) {
            observer.observe(document.body, { childList: true, subtree: true });
        }
    });

    window.UserPreferences = {
        DEFAULTS,
        get: getPref,
        set: setPref,
        applyAll: applyAllPreferences,
        applyLanguage,
        translateText,
        translateAllActiveCharts,
        playChime: playNotificationChime,
        formatCurrency: formatCurrencyPreference,
        resetInactivity: resetInactivityTimer
    };

    /**
     * Motor de Renderizado Visual No Bloqueante (TBT < 50ms | 60/120 FPS)
     * Procesa lotes con DocumentFragment y cede el control al hilo del compositor con requestAnimationFrame.
     */
    window.renderChunkedTable = function(containerTbody, items, rowTemplateFn, batchSize = 40, onComplete = null) {
        if (!containerTbody) return;
        containerTbody.innerHTML = '';
        if (!Array.isArray(items) || items.length === 0) {
            if (typeof onComplete === 'function') onComplete();
            return;
        }
        let currentIndex = 0;
        const total = items.length;

        function renderNextBatch() {
            const fragment = document.createDocumentFragment();
            const limit = Math.min(currentIndex + batchSize, total);

            for (let i = currentIndex; i < limit; i++) {
                const tr = document.createElement('tr');
                tr.innerHTML = rowTemplateFn(items[i], i);
                fragment.appendChild(tr);
            }

            containerTbody.appendChild(fragment);
            currentIndex = limit;

            if (currentIndex < total) {
                requestAnimationFrame(renderNextBatch);
            } else if (typeof onComplete === 'function') {
                onComplete();
            }
        }

        requestAnimationFrame(renderNextBatch);
    };
})();
